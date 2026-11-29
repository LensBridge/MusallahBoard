import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { JumuahStop } from './PrayerRail.jsx';

// What normalizePayload() makes of the jummah frame (time already 12-hour).
const slot = (time, khatib, room) => ({ time, khatib, room });

describe('JumuahStop', () => {
  afterEach(cleanup);

  it('says a room every khutbah shares once, under the name', () => {
    const { container } = render(
      <JumuahStop slots={[
        slot('12:30 PM', 'Ustadh Syed Hassan', 'Spigel Hall'),
        slot('1:20 PM', 'Br. Mohammad Arhaam Mukati', 'Spigel Hall'),
      ]} />,
    );
    expect(container.querySelector('.jumuah-room').textContent).toBe('Spigel Hall');
    expect(container.querySelectorAll('.jumuah-khatib small')).toHaveLength(0);
    const rows = [...container.querySelectorAll('.jumuah-slot')].map((r) => [
      r.querySelector('.jumuah-khatib').textContent, r.querySelector('.jumuah-time').textContent,
    ]);
    expect(rows).toEqual([['Ustadh Syed Hassan', '12:30 PM'], ['Br. Mohammad Arhaam Mukati', '1:20 PM']]);
  });

  it('puts each room under its khatib when they differ, or one is missing', () => {
    for (const second of ['Gym', '']) {
      const { container, unmount } = render(
        <JumuahStop slots={[slot('12:30 PM', 'A', 'Spigel Hall'), slot('1:20 PM', 'B', second)]} />,
      );
      expect(container.querySelector('.jumuah-room')).toBeNull();
      const rooms = [...container.querySelectorAll('.jumuah-khatib small')].map((s) => s.textContent);
      expect(rooms).toEqual(second ? ['Spigel Hall', 'Gym'] : ['Spigel Hall']);
      unmount();
    }
  });
});
