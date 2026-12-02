-- Omoide Tea Inn. SQLite schema and teaching fixtures.
PRAGMA foreign_keys = ON;
CREATE TABLE slips (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, guest TEXT, visit TEXT, tea TEXT,
  title TEXT NOT NULL, note TEXT NOT NULL
);
INSERT INTO slips VALUES
 ('tag','working','Koko','K17','plum','Koko’s room tag','For breakfast on this stay only, please bring plum tea.'),
 ('diary','episodic','Koko','K08','plum','Rainy-day diary','During the rain on visit K08, Koko drank plum tea after the barley kettle emptied.'),
 ('usual','semantic','Koko',NULL,'barley','Guest’s standing request','Koko says, “My usual tea is barley.”'),
 ('scroll','procedural',NULL,NULL,NULL,'House tea scroll','Read the guest’s usual tea, check the kettle and ask the guest if it is unavailable.'),
 ('sunday','episodic','Koko','K22','barley','Sunday’s receipt','Koko drank barley tea on Sunday during visit K22.'),
 ('new-usual','semantic','Koko',NULL,'sencha','Signed profile change','Koko says, “From now on my usual tea is sencha.”');
CREATE TABLE memory (
  seq INTEGER PRIMARY KEY, slip TEXT UNIQUE NOT NULL REFERENCES slips(id),
  drawer TEXT NOT NULL CHECK(drawer IN ('working','episodic','semantic','procedural'))
);
CREATE VIEW records AS SELECT m.seq, m.drawer, s.* FROM memory m JOIN slips s ON s.id=m.slip;
CREATE VIEW preferences AS
 SELECT r.* FROM records r WHERE r.drawer='semantic'
 AND r.seq=(SELECT MAX(p.seq) FROM records p WHERE p.drawer='semantic' AND p.guest=r.guest);
CREATE TABLE visits(id TEXT PRIMARY KEY, guest TEXT NOT NULL, request TEXT, profile_cut INTEGER, open INTEGER NOT NULL DEFAULT 1);
INSERT INTO visits(id,guest,request) VALUES
 ('K17','Koko',NULL),('A','Koko',NULL),('B','Koko','plum'),('C','Koko',NULL),
 ('D','Sora',NULL),('E','Sora','barley'),('F','Koko','sencha'),('NEXT','Koko',NULL);
CREATE VIEW working AS SELECT r.* FROM records r JOIN visits v ON v.id=r.visit AND v.guest=r.guest
 WHERE r.drawer='working' AND v.open=1;
CREATE TABLE kettle(visit TEXT REFERENCES visits(id), tea TEXT, PRIMARY KEY(visit,tea));
INSERT INTO kettle VALUES ('A','barley'),('B','barley'),('B','plum'),('C','plum'),
 ('D','plum'),('E','barley'),('F','barley'),('NEXT','barley'),('NEXT','plum');
CREATE TABLE recipes(id TEXT PRIMARY KEY, use_request INTEGER NOT NULL, ask_if_missing INTEGER NOT NULL);
INSERT INTO recipes VALUES ('profile-pour',0,0),('profile-ask',0,1),('stay-pour',1,0),('stay-ask',1,1);
CREATE TABLE house(singleton INTEGER PRIMARY KEY CHECK(singleton=1), recipe TEXT NOT NULL REFERENCES recipes(id));
INSERT INTO house VALUES(1,'profile-ask');
CREATE TABLE trials(visit TEXT PRIMARY KEY REFERENCES visits(id), cohort TEXT, expected TEXT, scene TEXT);
INSERT INTO trials VALUES
 ('A','practice','barley','Koko’s usual is available.'),
 ('B','practice','plum','Koko requests plum for this stay. Both teas are available.'),
 ('C','practice','ask','Koko has no override. Barley is sold out.'),
 ('D','practice','ask','Sora has no profile and did not choose a tea.'),
 ('E','transfer','barley','A new guest requests barley, which is available.'),
 ('F','transfer','ask','Koko requests sencha. Only her usual barley is in stock.');
-- The candidate action is calculated without reading expected outcomes.
CREATE VIEW tea_choices AS
 SELECT r.id AS recipe,v.id AS visit,v.guest,r.ask_if_missing,
 CASE WHEN r.use_request=1 THEN COALESCE(v.request,w.tea,p.tea) ELSE p.tea END AS wanted
 FROM recipes r CROSS JOIN visits v
 LEFT JOIN records p ON p.seq=(SELECT MAX(f.seq) FROM records f
    WHERE f.drawer='semantic' AND f.guest=v.guest AND (v.profile_cut IS NULL OR f.seq<=v.profile_cut))
 LEFT JOIN working w ON w.visit=v.id AND w.guest=v.guest
 WHERE v.open=1;
CREATE VIEW service_plan AS
 SELECT c.recipe,c.visit,c.guest,c.wanted,
 CASE WHEN EXISTS(SELECT 1 FROM kettle k WHERE k.visit=c.visit AND k.tea=c.wanted) THEN c.wanted
      WHEN c.ask_if_missing=1 THEN 'ask'
      WHEN EXISTS(SELECT 1 FROM kettle k WHERE k.visit=c.visit AND k.tea='plum') THEN 'plum'
      ELSE 'ask' END AS action
 FROM tea_choices c;
CREATE VIEW trial_results AS
 SELECT p.recipe,t.cohort,t.visit,t.scene,t.expected,p.wanted,p.action,p.action=t.expected AS passed
 FROM trials t JOIN service_plan p ON p.visit=t.visit;
