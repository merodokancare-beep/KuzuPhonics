# Kuzu Platform: Future Module Plug-in Guide
**Standard Operating Procedure for Effortless Near-Future Modular Expansion**

---

## 1. Architectural Philosophy (Open-Closed Principle)
The Kuzu Educational Governance Platform is engineered as a **Modular Monolith** using **Domain-Driven Design (DDD)**. 

Every business capability exists as an isolated domain folder under `/src/modules/`. This design guarantees that you can add new modules (e.g. *Foundational Numeracy / Math*, *Class 1–3 Primary Expansion*, or *Holistic Progress Card PDF Exporter*) **without modifying or endangering existing Phonics logic**.

---

## 2. Step-by-Step: Adding a New Module in 4 Steps

### Step 1: Create Your Module Folder
Create a new folder in `src/modules/<new_module_name>/`:
```
src/modules/numeracy/
├── numeracyController.js
├── numeracyRoutes.js
└── numeracyModel.js (optional)
```

### Step 2: Implement Your Controller & Routes
Create `numeracyRoutes.js`:
```javascript
const express = require('express');
const router = express.Router();
const { authenticateToken, requireRoles } = require('../../middleware/auth');

// Example endpoint for Foundational Numeracy Tasks
router.get('/activities', authenticateToken, (req, res) => {
  res.json({
    success: true,
    module: 'NUMERACY',
    activities: [
      { id: 1, title: 'Number Sense with Pinecones & Beads', grade: 'LKG' }
    ]
  });
});

module.exports = router;
```

### Step 3: Mount Your Router in `app.js`
Open `src/app.js` and register the new route:
```javascript
// Register new module
const numeracyRoutes = require('./modules/numeracy/numeracyRoutes');
app.use('/api/v1/numeracy', numeracyRoutes);
```

### Step 4: Enable the Module in the System Registry
Add a row in the `system_modules` database table:
```sql
INSERT INTO system_modules (module_code, title, is_enabled) 
VALUES ('NUMERACY', 'Kuzu Ganit Foundational Numeracy', TRUE);
```
Once enabled, the mobile app and web admin portal dynamically discover the new module via `GET /api/v1/system/modules` and display the new navigation cards automatically!

---

## 3. Reusable Core Infrastructure
Any new module automatically inherits:
1. **4-Tier RBAC & JWT Authentication**: `authenticateToken`, `requireRoles(['SUPER_ADMIN', 'TEACHER'])`.
2. **Sikkim Geographical Scoping**: All queries automatically filter by `district_id` or `block_id`.
3. **Embedded Client FFmpeg Video Compression**: Reuse the mobile compression pipeline for math/activity video proofs.
4. **Offline-First SQLite Cache**: Reuse the local SQLite synchronization daemon.
