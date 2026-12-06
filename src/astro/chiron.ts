import * as A from 'astronomy-engine'

/**
 * Chiron (2060) from osculating heliocentric orbital elements (J2000 ecliptic).
 * Astronomy-engine has no minor bodies, so this is a two-body approximation.
 * Accuracy is roughly within 1° for recent decades and degrades further from the epoch,
 * because Saturn and Uranus perturb Chiron's orbit. Production should use
 * Swiss Ephemeris (commercial licence) or JPL Horizons data.
 */
const EL = {
  a: 13.692, // AU
  e: 0.37895,
  i: 6.9265, // deg
  node: 209.299, // longitude of ascending node, deg
  peri: 339.254, // argument of perihelion, deg
  tpUt: 2450127.5 - 2451545.0, // perihelion 1996-02-14 as days from J2000
}
const DEG = Math.PI / 180
const OBLIQ_J2000 = 23.4392911 * DEG
const N = 0.9856076686 / Math.pow(EL.a, 1.5) // mean motion deg/day

function solveKepler(M: number, e: number) {
  let E = M + e * Math.sin(M)
  for (let k = 0; k < 30; k++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E))
    E -= dE
    if (Math.abs(dE) < 1e-12) break
  }
  return E
}

/** Heliocentric EQJ vector of Chiron (AU). */
function chironHelio(ut: number) {
  const M = ((N * (ut - EL.tpUt)) % 360) * DEG
  const E = solveKepler(M, EL.e)
  const xp = EL.a * (Math.cos(E) - EL.e)
  const yp = EL.a * Math.sqrt(1 - EL.e * EL.e) * Math.sin(E)
  const w = EL.peri * DEG, O = EL.node * DEG, i = EL.i * DEG
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(i), si = Math.sin(i)
  // ecliptic J2000
  const x = (cO * cw - sO * sw * ci) * xp + (-cO * sw - sO * cw * ci) * yp
  const y = (sO * cw + cO * sw * ci) * xp + (-sO * sw + cO * cw * ci) * yp
  const z = sw * si * xp + cw * si * yp
  // to equatorial J2000
  return {
    x,
    y: y * Math.cos(OBLIQ_J2000) - z * Math.sin(OBLIQ_J2000),
    z: y * Math.sin(OBLIQ_J2000) + z * Math.cos(OBLIQ_J2000),
  }
}

export function chironLongitude(time: A.AstroTime): number {
  const earth = A.HelioVector(A.Body.Earth, time)
  // one light-time iteration
  let c = chironHelio(time.ut)
  const dist = Math.hypot(c.x - earth.x, c.y - earth.y, c.z - earth.z)
  c = chironHelio(time.ut - dist * 0.0057755183) // AU light-time in days
  const v = new A.Vector(c.x - earth.x, c.y - earth.y, c.z - earth.z, time)
  return A.Ecliptic(v).elon
}
