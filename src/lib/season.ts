export type SeasonKey = 'spring' | 'summer' | 'autumn' | 'winter';

export interface SeasonAmbience {
  key: SeasonKey;
  label: string;
  whisper: string;
  washGradient: string;
  accentDot: string;
}

export function getCurrentSeason(date: Date = new Date()): SeasonAmbience {
  const m = date.getMonth(); // 0-indexed

  if (m >= 2 && m <= 4) {
    return {
      key: 'spring',
      label: 'Spring light',
      whisper: 'Soft blossoms & quiet beginnings',
      washGradient:
        'radial-gradient(ellipse 65% 42% at 50% 10%, rgba(242, 208, 214, 0.24), transparent 70%)',
      accentDot: '#dfa8b4',
    };
  }

  if (m >= 5 && m <= 7) {
    return {
      key: 'summer',
      label: 'Summer dusk',
      whisper: 'Warm fireflies & unhurried evenings',
      washGradient:
        'radial-gradient(ellipse 65% 42% at 50% 10%, rgba(244, 215, 134, 0.22), transparent 70%)',
      accentDot: '#e3be68',
    };
  }

  if (m >= 8 && m <= 10) {
    return {
      key: 'autumn',
      label: 'Autumn calm',
      whisper: 'Golden leaves & warm tea afternoons',
      washGradient:
        'radial-gradient(ellipse 65% 42% at 50% 10%, rgba(226, 178, 128, 0.22), transparent 70%)',
      accentDot: '#d19866',
    };
  }

  return {
    key: 'winter',
    label: 'Winter stillness',
    whisper: 'Candlelight & moments kept warm inside',
    washGradient:
      'radial-gradient(ellipse 65% 42% at 50% 10%, rgba(212, 222, 240, 0.24), transparent 70%)',
    accentDot: '#b6c5dc',
  };
}
