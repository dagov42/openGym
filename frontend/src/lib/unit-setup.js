// Use the explicit region, not the language: English is not necessarily imperial.
export function initialUnits(locale) {
  let region
  try { region = new Intl.Locale(locale).region } catch { /* no useful region */ }
  return {
    unit: region === 'US' ? 'lb' : 'kg',
    measureUnit: region === 'US' ? 'in' : 'cm',
    speedUnit: region === 'US' || region === 'GB' ? 'mph' : 'kmh',
  }
}
