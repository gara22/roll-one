/** What the cigarette is rolled from. Supplies differ in looks only. */
export interface Supplies {
  paper: { name: string; packet: string; sheet: string; glue: string }
  filter: { body: string; tip: string }
  tobacco: { strand: string; dark: string }
}

export const PLAIN_SUPPLIES: Supplies = {
  paper: { name: 'PAPÍR', packet: '#1f4fa3', sheet: '#fff8ea', glue: '#ecd09a' },
  filter: { body: '#f0b254', tip: '#fff3d6' },
  tobacco: { strand: '#7a4419', dark: '#4f2a0e' },
}
