/** Indices match the five packed attributes in the particle shader. */
export const specimens = [
  { field: 'cosmology', image: 'galaxy', description: 'A spiral galaxy seen at an angle.' },
  {
    field: 'batteries',
    image: 'cell',
    description: 'A cutaway cylindrical cell exposes the spiral of wound electrodes.',
  },
  {
    field: 'solar',
    image: 'photovoltaic',
    description: 'A tilted photovoltaic module with its cell grid and fine current collectors.',
  },
  {
    field: 'materials',
    image: 'lattice',
    description: 'Alternating atoms and bonds in a cubic crystal lattice.',
  },
  {
    field: 'mechinterp',
    image: 'model',
    description:
      'A highlighted path traces selected attention heads across four transformer layers.',
  },
] as const;
