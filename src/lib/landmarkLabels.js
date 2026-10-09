// Afgekorte minimap-labels per landmark-id; onbekende id's krijgen geen label.
const LABELS = {
  martinitoren: 'Martini',
  martinikerk: 'Martinikerk',
  forum: 'Forum',
  academiegebouw: 'Academie',
  aakerk: 'A-kerk',
  stadhuis: 'Stadhuis',
  korenbeurs: 'Korenbeurs',
  nieuwekerk: 'Nieuwe Kerk',
};

export function landmarkLabel(id) {
  return Object.hasOwn(LABELS, id) ? LABELS[id] : null;
}
