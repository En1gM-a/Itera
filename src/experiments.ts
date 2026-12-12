type Experiment = {
  name: string
  label: string
  unit: string
  min: number
  max: number
  step: number
  initial: number
  dragAxis: 'x' | 'y'
  travel: number
  question: string
  equation: string
  outputs: string[]
  calculate: (value: number) => number[]
}

// Pointer deltas and the full travel distance share the drawing's SVG coordinates.
export function dragValue(model: Experiment, start: number, dx: number, dy: number) {
  const delta = model.dragAxis === 'x' ? dx : -dy
  const raw = start + (delta / model.travel) * (model.max - model.min)
  const snapped = model.min + Math.round((raw - model.min) / model.step) * model.step
  return Math.max(model.min, Math.min(model.max, Number(snapped.toFixed(3))))
}

export const experiments: Experiment[] = [
  {
    name: 'Bridge',
    label: 'Truck position from the left tower',
    unit: 'm',
    min: 0,
    max: 180,
    step: 1,
    initial: 72,
    dragAxis: 'x',
    travel: 246,
    question:
      'Move the 120 kN truck across the 180 m span. Treat the deck between the towers as a simply supported beam and ignore its own weight.',
    equation: 'Right reaction = 120 × position / 180',
    outputs: ['Left reaction (kN)', 'Right reaction (kN)'],
    calculate: (x) => [(120 * (180 - x)) / 180, (120 * x) / 180],
  },
  {
    name: 'Crane',
    label: 'Distance from the mast',
    unit: 'm',
    min: 6,
    max: 24,
    step: 1,
    initial: 18,
    dragAxis: 'x',
    travel: (24 - 6) * 4,
    question:
      'Slide the trolley along the jib. How does the moment of a 15 kN load about the mast change as the trolley moves away?',
    equation: 'Moment = 15 kN × distance',
    outputs: ['Load moment (kN·m)'],
    calculate: (x) => [15 * x],
  },
  {
    name: 'Tower',
    label: 'Number of floors',
    unit: '',
    min: 5,
    max: 20,
    step: 1,
    initial: 16,
    dragAxis: 'y',
    travel: (20 - 5) * 6.7,
    question:
      'Add or remove floors. Each storey is 3.2 m tall, measured from one floor slab to the next. The roof equipment is excluded.',
    equation: 'Height = floors × 3.2 m',
    outputs: ['Roof height (m)'],
    calculate: (x) => [x * 3.2],
  },
  {
    name: 'Beam',
    label: 'Steel beam length',
    unit: 'm',
    min: 1,
    max: 8,
    step: 0.1,
    initial: 4,
    dragAxis: 'x',
    travel: 100,
    question:
      'Stretch the beam while keeping its I-shaped cross section fixed at 87 cm². Steel has a density of about 7,850 kg/m³.',
    equation: 'Mass = 7,850 × 0.0087 × length',
    outputs: ['Beam mass (kg)'],
    calculate: (x) => [7850 * 0.0087 * x],
  },
  {
    name: 'Pipe',
    label: 'Water velocity',
    unit: 'm/s',
    min: 0.1,
    max: 3,
    step: 0.1,
    initial: 1.5,
    dragAxis: 'x',
    travel: 110,
    question:
      'Change the average speed of water in a full pipe with an inside diameter of 300 mm. How many litres pass through each second?',
    equation: 'Flow = π × (0.15 m)² × velocity × 1,000',
    outputs: ['Flow rate (L/s)'],
    calculate: (x) => [Math.PI * 0.15 ** 2 * x * 1000],
  },
]
