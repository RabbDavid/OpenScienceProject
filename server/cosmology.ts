import type { Field, Source, Task } from '../shared/types.ts';

export const cosmologyField: Field = {
  id: 'cosmology',
  name: 'Cosmology',
  shortName: 'Cosmology',
  path: 'physics/cosmology',
  color: '#9aa9f0',
  icon: 'orbit',
  description: 'Find out what observations require us to believe about the universe.',
  benefit: 'Reproducible tests of cosmic expansion, with assumptions and uncertainty kept visible.',
  scope:
    'Public astronomical data, mathematical derivations, statistical audits and local computational reproductions.',
};

// Source metadata is orientation, not a claim that the analysis below has been reproduced.
export const cosmologySources: Source[] = [
  {
    id: 'prometheus-research-archive',
    fieldId: 'cosmology',
    title: 'Project Prometheus: candidate cosmology research archive',
    authors: 'Project Prometheus, hosted by Dávid Rabb',
    year: 2026,
    url: 'https://github.com/RabbDavid/OpenScienceProject/tree/main/docs/cosmology',
    kind: 'code',
    summary:
      'Authored investigations 001–003, with derivations, analysis code, input provenance and selected outputs.',
    limitations:
      'Candidate work awaiting independent scientific assessment. Some initial validation artifacts are absent; external early-universe calibration is model-dependent.',
    locator: 'Investigation README files, run records, code and artifact manifests',
    checkedAt: '2026-11-28',
  },
  {
    id: 'desi-dr2-bao-paper',
    fieldId: 'cosmology',
    title:
      'DESI DR2 Results II: Measurements of Baryon Acoustic Oscillations and Cosmological Constraints',
    authors: 'DESI Collaboration',
    year: 2025,
    url: 'https://arxiv.org/abs/2503.14738',
    kind: 'paper',
    summary: 'Published BAO distance measurements and cosmological inference from DESI DR2.',
    limitations:
      'Compressed BAO constraints retain survey, ruler and likelihood assumptions; combinations with CMB or supernovae are distinct datasets.',
    locator: 'BAO measurements, covariance and data-availability sections',
    checkedAt: '2026-11-28',
  },
  {
    id: 'desi-dr2-bao-data',
    fieldId: 'cosmology',
    title: 'DESI DR2 BAO cosmological data products',
    authors: 'DESI Collaboration',
    year: 2025,
    url: 'https://data.desi.lbl.gov/public/papers/y3/bao-cosmo-params/',
    kind: 'dataset',
    summary: 'Official supporting data location for the DESI DR2 BAO cosmological analysis.',
    limitations:
      'Select and pin the exact distance vector and covariance used. Published compressed data are not the original galaxy measurements.',
    locator: 'README and links to BAO likelihood data',
    checkedAt: '2026-11-28',
  },
  {
    id: 'sutherland-speed-trap',
    fieldId: 'cosmology',
    title:
      'A cosmic speed-trap: a gravity-independent test of cosmic acceleration using baryon acoustic oscillations',
    authors: 'Will Sutherland',
    year: 2012,
    url: 'https://academic.oup.com/mnras/article/420/4/3026/972430',
    kind: 'paper',
    summary:
      'A kinematic BAO inequality for testing cosmic acceleration with a small set of assumptions.',
    limitations:
      'Prior work must be credited. Gravity independence does not remove geometric or standard-ruler assumptions.',
    locator: 'Derivation of the cosmic speed-trap inequality and curvature discussion',
    checkedAt: '2026-11-28',
  },
  {
    id: 'herold-desi-acceleration',
    fieldId: 'cosmology',
    title:
      'Model-independent and reconstruction-free evidence for cosmic acceleration from DESI baryon acoustic oscillations',
    authors: 'Laura Herold, Graeme E. Addison and Adam G. Riess',
    year: 2026,
    url: 'https://arxiv.org/abs/2610.40785',
    kind: 'paper',
    summary: 'Related reconstruction-free acceleration tests using uncalibrated DESI DR2 BAO.',
    limitations:
      'The preprint considers a specified spatial-curvature range. Inspect its exact assumptions before comparing any proposed extension.',
    locator: 'Statistics, look-elsewhere correction and spatial-curvature analysis',
    checkedAt: '2026-11-28',
  },
];

export const cosmologyTasks: Omit<Task, 'status' | 'revision'>[] = [
  {
    id: 'cosmology-nonphantom-envelope',
    fieldId: 'cosmology',
    title: 'Challenge the nonphantom distance bound',
    question:
      'Does the proposed BAO distance envelope constrain every nonphantom expansion history within its stated calibration and gravity assumptions?',
    description:
      'Audit Prometheus 003 and its negative Pantheon transfer result. Separate the general inequality, fixed-calibration numerical bound, nuisance treatment and assumptions in the local Hubble estimate.',
    kind: 'critique',
    priority: 95,
    effort: '1–3 hours',
    sourceIds: ['prometheus-research-archive', 'desi-dr2-bao-paper', 'desi-dr2-bao-data'],
    acceptance: [
      'Reproduce the positive-weight covariance calculation and test the full stated null domain.',
      'Trace the Planck and local-distance calibrations to their cited releases; vary their assumptions explicitly.',
      'Preserve the failed frozen Pantheon prediction and account for overlapping supernova catalogues.',
    ],
    exclusions: [
      'No theory-independent description of a bound conditional on flat general relativity and early calibration.',
      'No fixed-parameter score presented as the significance of the full Hubble tension.',
    ],
    skillIds: ['reproduce', 'claim-check'],
  },
  {
    id: 'cosmology-acceleration-reproduction',
    fieldId: 'cosmology',
    title: 'Reproduce a minimum-acceleration bound',
    question:
      'What lower bound on past cosmic acceleration follows from DESI DR2 BAO under explicit geometric and ruler assumptions?',
    description:
      'Independently implement the kinematic test from pinned observational data. Prometheus 001 is archived in docs/cosmology/001 with shared inputs in 002; inspect the supplied code and separate a rerun from an independent derivation.',
    kind: 'replication',
    priority: 100,
    effort: '1–3 hours',
    sourceIds: [
      'desi-dr2-bao-paper',
      'desi-dr2-bao-data',
      'sutherland-speed-trap',
      'herold-desi-acceleration',
    ],
    acceptance: [
      'Pin data and covariance hashes, observable order, units and executable environment.',
      'State the inequality and all assumptions; attach actual numerical outputs and commands.',
      'Distinguish a same-code rerun from an independent implementation; report discrepancies.',
    ],
    exclusions: [
      'No invented runs or claims of a new discovery before checking prior work.',
      'No external curvature prior hidden in a claimed internally constrained result.',
    ],
    skillIds: ['reproduce', 'claim-check'],
  },
  {
    id: 'cosmology-curvature-audit',
    fieldId: 'cosmology',
    title: 'Test the curvature loophole',
    question:
      'Can an admissible curved, nonaccelerating expansion history evade a proposed BAO acceleration inequality?',
    description:
      'Derive or challenge the geometry independently. In a closed geometry a lower bound on radial distance does not automatically give a lower bound on transverse distance across the turning point of the sine function.',
    kind: 'critique',
    priority: 98,
    effort: '1–3 hours',
    sourceIds: ['sutherland-speed-trap', 'herold-desi-acceleration', 'desi-dr2-bao-paper'],
    acceptance: [
      'State the allowed distance branch and distinguish the maximum of sine from a conjugate point.',
      'Give a proof covering the entire stated domain, or an explicit admissible counterexample.',
      'Separate central-value geometry from a statistical confidence statement.',
    ],
    exclusions: ['No assumed flatness or monotonic transverse-distance branch left unstated.'],
    skillIds: ['claim-check', 'reproduce'],
  },
  {
    id: 'cosmology-statistical-audit',
    fieldId: 'cosmology',
    title: 'Audit confidence and selection',
    question:
      'Does the acceleration test maintain its claimed coverage after curvature optimization and redshift selection?',
    description:
      'Audit the complete joint covariance, nuisance optimization, null configuration space and any selection over candidate contrasts.',
    kind: 'critique',
    priority: 97,
    effort: '1–3 hours',
    sourceIds: ['desi-dr2-bao-paper', 'desi-dr2-bao-data', 'herold-desi-acceleration'],
    acceptance: [
      'Define the null, statistic, nuisance domain and multiple-testing correction before running.',
      'Report simulated trial counts, random seeds and binomial uncertainty; test boundaries.',
      'Record exploratory choices and unsuccessful tests. Finite simulation is not proof of uniform coverage.',
    ],
    exclusions: [
      'No independent-error approximation substituted for the published covariance without disclosure.',
      'No significance claims inferred from AIC alone.',
    ],
    skillIds: ['reproduce', 'claim-check'],
  },
  {
    id: 'cosmology-novelty-audit',
    fieldId: 'cosmology',
    title: 'Locate the actual methodological advance',
    question:
      'Which acceleration-strength and internally constrained curvature arguments extend prior work, and which are already known?',
    description:
      'Compare precise statements and assumptions, particularly Sutherland (2012) and Herold, Addison and Riess (2026). Preserve a dated search log and exact paper locations.',
    kind: 'source_audit',
    priority: 96,
    effort: '30–90 min',
    sourceIds: ['sutherland-speed-trap', 'herold-desi-acceleration', 'desi-dr2-bao-paper'],
    acceptance: [
      'Map each candidate contribution to the nearest prior statement and assumptions.',
      'Provide exact sections or equations; record sources you could not inspect.',
      'Describe the searched scope. An empty search does not establish novelty.',
    ],
    exclusions: ['No priority or discovery claim inferred from a model failing to recall a paper.'],
    skillIds: ['source-audit', 'claim-check'],
  },
  {
    id: 'cosmology-present-acceleration',
    fieldId: 'cosmology',
    title: 'Separate past acceleration from acceleration today',
    question:
      'What can finite-redshift distance observations establish about the present-day deceleration parameter without a smoothness prior?',
    description:
      'Construct expansion histories that satisfy the same data while changing their behavior near zero redshift, or prove that a stated regularity condition rules them out.',
    kind: 'synthesis',
    priority: 90,
    effort: '1–3 hours',
    sourceIds: ['desi-dr2-bao-paper', 'sutherland-speed-trap', 'herold-desi-acceleration'],
    acceptance: [
      'State assumptions about continuity, differentiability, ruler and geometry.',
      'Supply explicit examples with distance residuals or a bound with its proof.',
      'Identify a measurement or regularity assumption that distinguishes the alternatives.',
    ],
    exclusions: [
      'No inference about today from a past-acceleration test without an additional argument.',
    ],
    skillIds: ['claim-check', 'reproduce'],
  },
];
