/** Indices match the five packed attributes in the particle shader. */
export const specimens = [
  { field: 'cosmology', image: 'galaxy', description: 'A spiral galaxy seen at an angle.' },
  {
    field: 'batteries',
    image: 'cell',
    description:
      'A cutaway battery cell shows the spiral winding and the exposed edges of its foil layers.',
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
      'Four rows of attention matrices, with a copper path connecting one head in each transformer layer.',
  },
] as const;
