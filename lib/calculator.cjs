const BEATS_PER_BAR = {
  '4/4': 4,
  '3/4': 3,
  '6/8': 6,
};

function round2(value) {
  return Math.round(value * 100) / 100;
}

function calculateTempoAndDelay({ bpm, timeSignature, bars }) {
  const msPerBeatExact = 60000 / bpm;
  const quarterMsExact = msPerBeatExact;
  const eighthMsExact = msPerBeatExact / 2;
  const sixteenthMsExact = msPerBeatExact / 4;
  const dottedEighthMsExact = eighthMsExact * 1.5;

  const beatsInBar = BEATS_PER_BAR[timeSignature];
  const barDurationMsExact =
    timeSignature === '6/8'
      ? beatsInBar * eighthMsExact
      : beatsInBar * msPerBeatExact;

  const barLengthSecExact = barDurationMsExact / 1000;
  const totalLengthSecExact = barLengthSecExact * bars;

  return {
    msPerBeat: round2(msPerBeatExact),
    delaysMs: {
      quarter: round2(quarterMsExact),
      eighth: round2(eighthMsExact),
      sixteenth: round2(sixteenthMsExact),
      dottedEighth: round2(dottedEighthMsExact),
    },
    barLengthSec: round2(barLengthSecExact),
    totalLengthSec: round2(totalLengthSecExact),
  };
}

module.exports = { calculateTempoAndDelay };