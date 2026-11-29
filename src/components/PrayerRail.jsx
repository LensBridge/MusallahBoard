// Left rail — prayer timeline (distance hierarchy) + Jummah card.
import { formatTo12, toMinutes, zonedMinutes } from '../models/index.js';
import { classifyPrayers } from '../utils/prayers.js';
import { BrandGlyph } from './icons.jsx';

export default function PrayerRail({ data, now, showJummah, brothers }) {
  const { prayers, jummahPrayers, timezone } = data;
  const { ordered, next, current } = classifyPrayers(prayers, now, timezone);
  const nowM = zonedMinutes(now, timezone);

  return (
    <aside className="rail">
      <div className="rail-brand">
        <div className="brand-mark"><BrandGlyph /></div>
        <div className="brand-text">
          {/* <div className="brand-eyebrow">UTM · MSA</div> */}
          <div className="brand-name"><b>MUSALLAH</b>BOARD</div>
        </div>
      </div>

      <div className="prayer-list">
        {ordered.map((key) => {
          const p = prayers[key];
          let cls = 'prayer-row';
          if (key === current) cls += ' active';
          else if (key === next) cls += ' next';
          else if (toMinutes(p.adhan) < nowM) cls += ' passed';
          const hanafi = key === 'asr' && p.hanafiAdhan;
          return (
            <div key={key} className={cls} data-prayer={key}>
              <div className="prayer-pip" />
              <div className="prayer-name">{p.english}</div>
              <div className="prayer-time">{formatTo12(p.adhan)}</div>
              {hanafi && (
                <div className="prayer-sub">Hanafī · {formatTo12(p.hanafiAdhan)}</div>
              )}
            </div>
          );
        })}
      </div>

      {showJummah && jummahPrayers.length > 0 && <JumuahStop slots={jummahPrayers} />}
    </aside>
  );
}


/**
 * Jumuʿah as one more stop on the prayer line: its own diamond and name in
 * the prayers' lettering, and each khutbah a row beneath it on the prayer
 * grid, khatib where the prayer names are and time where the prayer times
 * are. A room every khutbah shares is said once, under the name; otherwise
 * each khatib carries their own.
 */
export function JumuahStop({ slots }) {
  const rooms = [...new Set(slots.map((j) => j.room).filter(Boolean))];
  const shared = rooms.length === 1 && slots.every((j) => j.room === rooms[0]) ? rooms[0] : '';
  return (
    <section className="jumuah" aria-label="Jumuʿah">
      <div className="jumuah-head">
        <span className="jumuah-pip" />
        <span className="jumuah-name">Jumuʿah</span>
        <span className="jumuah-day">Friday</span>
        {shared && <span className="jumuah-room">{shared}</span>}
      </div>
      {slots.map((j, i) => (
        <div key={i} className="jumuah-slot">
          <span className="jumuah-dot" />
          <span className="jumuah-khatib">
            {j.khatib}
            {!shared && j.room && <small>{j.room}</small>}
          </span>
          <span className="jumuah-time">{j.time}</span>
        </div>
      ))}
    </section>
  );
}
