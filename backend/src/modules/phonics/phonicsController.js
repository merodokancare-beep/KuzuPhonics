const { memoryStore, saveStore, logAuditEvent } = require('../../database/db');
const { SEASON_2027_MONTHS, TEACHERS_GUIDE_2027_META } = require('../../database/curriculum2027');

const MONTH_ORDER = {
  FEBRUARY: 0, MARCH: 1, APRIL: 2, MAY: 3, JUNE: 4,
  JULY: 5, AUGUST: 6, SEPTEMBER: 7, OCTOBER: 8, NOVEMBER: 9, DECEMBER: 10
};

// GET /api/v1/phonics/curriculum?grade=LKG&month=MARCH
async function getCurriculum(req, res) {
  const { grade, month } = req.query;
  let curriculums = [...(memoryStore.phonics_curriculums || [])];

  if (grade && grade !== 'ALL') {
    curriculums = curriculums.filter(c => String(c.grade || '').toUpperCase() === String(grade).toUpperCase());
  }
  if (month && month !== 'ALL') {
    curriculums = curriculums.filter(c => String(c.month_name || '').toUpperCase() === String(month).toUpperCase());
  }

  // Sort chronologically (March -> November), then by grade (Nursery -> LKG -> UKG)
  const gradeOrder = { NURSERY: 1, LKG: 2, UKG: 3 };
  curriculums.sort((a, b) => {
    const mA = MONTH_ORDER[String(a.month_name || '').toUpperCase()] ?? 99;
    const mB = MONTH_ORDER[String(b.month_name || '').toUpperCase()] ?? 99;
    if (mA !== mB) return mA - mB;
    return (gradeOrder[String(a.grade || '').toUpperCase()] || 9) - (gradeOrder[String(b.grade || '').toUpperCase()] || 9);
  });

  const result = curriculums.map(c => {
    const tasks = (memoryStore.phonics_tasks || []).filter(t => Number(t.curriculum_id) === Number(c.id));
    return {
      ...c,
      tasks
    };
  });

  return res.status(200).json({
    success: true,
    academicSession: 'March–November 2027',
    months: SEASON_2027_MONTHS,
    count: result.length,
    curriculums: result
  });
}

// GET /api/v1/phonics/teachers-guide?grade=NURSERY|LKG|UKG
// Combines official 2027 Teachers' Guide metadata with live dynamic CMS curriculums & tasks
async function getTeachersGuide(req, res) {
  const requestedGrade = String(req.query.grade || '').toUpperCase();
  const buildForGrade = (g) => {
    const meta = TEACHERS_GUIDE_2027_META[g] || TEACHERS_GUIDE_2027_META.LKG;
    const modules = (memoryStore.phonics_curriculums || [])
      .filter(c => String(c.grade || '').toUpperCase() === g)
      .sort((a, b) => (MONTH_ORDER[String(a.month_name || '').toUpperCase()] ?? 99) - (MONTH_ORDER[String(b.month_name || '').toUpperCase()] ?? 99))
      .map(c => ({
        ...c,
        tasks: (memoryStore.phonics_tasks || []).filter(t => Number(t.curriculum_id) === Number(c.id))
      }));
    return {
      ...meta,
      monthsCount: modules.length,
      modules
    };
  };

  if (requestedGrade && TEACHERS_GUIDE_2027_META[requestedGrade]) {
    return res.status(200).json({
      success: true,
      academicSession: 'March–November 2027',
      guide: buildForGrade(requestedGrade)
    });
  }

  return res.status(200).json({
    success: true,
    academicSession: 'March–November 2027',
    months: SEASON_2027_MONTHS,
    guides: {
      NURSERY: buildForGrade('NURSERY'),
      LKG: buildForGrade('LKG'),
      UKG: buildForGrade('UKG')
    }
  });
}

// GET /api/v1/phonics/tasks/:id
async function getTaskById(req, res) {
  const taskId = parseInt(req.params.id, 10);
  const task = memoryStore.phonics_tasks.find(t => t.id === taskId);

  if (!task) {
    return res.status(404).json({ success: false, message: `Task with id ${taskId} not found.` });
  }

  const curriculum = memoryStore.phonics_curriculums.find(c => c.id === task.curriculum_id);

  return res.status(200).json({
    success: true,
    task: {
      ...task,
      curriculum: curriculum || null
    }
  });
}

// GET /api/v1/phonics/tasks/:id/interactive-reference
async function getInteractiveReference(req, res) {
  const taskId = parseInt(req.params.id, 10);
  const task = memoryStore.phonics_tasks.find(t => t.id === taskId);

  if (!task) {
    return res.status(404).json({ success: false, message: `Task with id ${taskId} not found.` });
  }

  return res.status(200).json({
    success: true,
    taskId: task.id,
    activityTitle: task.title,
    videoUrl: task.reference_video_url,
    youtubeUrl: task.youtube_url,
    audioUrl: task.reference_audio_url,
    interactiveCuePoints: task.interactive_cue_points || [],
    offlineCaching: {
      estimatedDownloadSizeMb: 8.5,
      offlineSupported: true,
      codec: 'H.264 Baseline / AAC Stereo'
    }
  });
}

// PUT /api/v1/phonics/tasks/:id/cue-points
// Super Admin updates interactive hotspots, slow-mo cues, or checkpoints on a reference video
async function updateInteractiveCuePoints(req, res) {
  const taskId = parseInt(req.params.id, 10);
  const { interactive_cue_points } = req.body;
  const task = memoryStore.phonics_tasks.find(t => t.id === taskId);

  if (!task) {
    return res.status(404).json({ success: false, message: `Task with id ${taskId} not found.` });
  }

  if (!Array.isArray(interactive_cue_points)) {
    return res.status(400).json({ success: false, message: 'interactive_cue_points must be an array.' });
  }

  task.interactive_cue_points = interactive_cue_points;
  saveStore();
  logAuditEvent(req.user.id, 'TASK_CUE_POINTS_UPDATED', 'phonics_tasks', task.id, { count: interactive_cue_points.length });

  return res.status(200).json({
    success: true,
    message: `Interactive cue-points updated for task "${task.title}".`,
    taskId: task.id,
    interactiveCuePoints: task.interactive_cue_points
  });
}

// GET /api/v1/phonics/phonemes-library?group=...
// Complete 44 English Phonemes Library & Official Kuzu Phonics Song
async function getPhonemesLibrary(req, res) {
  const { group } = req.query;
  let phonemes = memoryStore.phonemes_library || [];

  if (group && group !== 'ALL') {
    phonemes = phonemes.filter(p => p.group.toLowerCase().includes(group.toLowerCase()));
  }

  return res.status(200).json({
    success: true,
    anthem: {
      title: 'Official Kuzu Phonics Song (DIET Gangtok)',
      audio_url: 'https://cdn.sikkim.gov.in/kuzu/audio/kuzu_phonics_song.mp3',
      lyrics_preview: 'Kuzu the Snow Leopard leaps and sounds / Come let us sing the phonics rounds! / A says /æ/ like apple and ant, / B says /b/ in our morning chant!'
    },
    count: phonemes.length,
    totalStandardPhonemes: 44,
    groups: ['Short Vowel', 'Long Vowel', 'Consonant', 'Digraph', 'Diphthong & R-Controlled'],
    phonemes
  });
}

module.exports = {
  getCurriculum,
  getTeachersGuide,
  getTaskById,
  getInteractiveReference,
  updateInteractiveCuePoints,
  getPhonemesLibrary
};
