// Projects have no color in the API, so each one gets a stable color from its id.
const PROJECT_COLORS = ['#7e3a8f', '#14b8a6', '#005afb', '#eb6834', '#e87ba4'] as const

export function projectColor(id: number): string {
  return PROJECT_COLORS[id % PROJECT_COLORS.length]!
}
