import type { CityWeather, TempUnit } from '../types';
import { formatWeekdayFromISO } from '../utils/time';
import {
  describeAQI,
  describeDewPoint,
  describePM25,
  describeUV,
  describeWMO,
  formatConditionsSummary,
  formatDailySummary,
  formatTemp,
  formatForecastOutlook,
  formatWind,
} from '../utils/weather';
import { WeatherIcon } from './WeatherIcon';

interface InsightsBandProps {
  weather: CityWeather | undefined;
  units: TempUnit;
}

export function InsightsBand(props: InsightsBandProps) {
  var weather = props.weather;
  if (!weather) {
    return null;
  }

  var daily = weather.daily ? weather.daily.slice(0, 10) : [];
  var forecastTitle =
    daily.length >= 10
      ? '10-Day Forecast'
      : daily.length > 0
        ? String(daily.length) + '-Day Forecast'
        : 'Forecast Unavailable';
  var forecastMin = 999;
  var forecastMax = -999;
  for (var i = 0; i < daily.length; i++) {
    if (daily[i].lowC < forecastMin) forecastMin = daily[i].lowC;
    if (daily[i].highC > forecastMax) forecastMax = daily[i].highC;
  }
  var forecastSpan = Math.max(1, forecastMax - forecastMin);

  var aqiVal = typeof weather.usAqi === 'number' ? weather.usAqi : null;
  var aqiDesc = aqiVal !== null ? describeAQI(aqiVal) : null;
  var pm25Val = typeof weather.pm25 === 'number' ? weather.pm25 : null;
  var pm25Desc = pm25Val !== null ? describePM25(pm25Val) : null;
  var pm25Text =
    pm25Val !== null
      ? pm25Val < 10
        ? pm25Val.toFixed(1)
        : String(Math.round(pm25Val))
      : null;

  var showUV = weather.isDay;
  var uvVal =
    typeof weather.uvIndex === 'number'
      ? weather.uvIndex
      : daily.length > 0
        ? daily[0].uvIndexMax
        : null;
  var uvDesc = uvVal !== null ? describeUV(uvVal) : null;
  var dewVal = typeof weather.dewPointC === 'number' ? weather.dewPointC : null;
  var dewDesc = dewVal !== null ? describeDewPoint(dewVal) : null;

  // Today's rain total / sunshine hours sit in the Air & Conditions bottom row;
  // low-visibility notes sit in its header, and the forecast card gets the week outlook.
  var todayStat = formatDailySummary(
    weather.precipSumMm,
    weather.sunshineSeconds,
    props.units
  );
  var conditionsSummary = formatConditionsSummary(weather, props.units);
  var forecastOutlook = formatForecastOutlook(daily, props.units);
  var forecastSub = forecastOutlook;
  if (daily.length > 5) {
    forecastSub = forecastSub
      ? forecastSub + ' · Swipe for later days'
      : 'Swipe for later days';
  }

  return (
    <section
      class="insights-band"
      aria-label={forecastTitle + ' and air conditions'}
    >
      <div class="insights-card insights-forecast">
        <div class="insights-header">
          <span class="insights-title">{forecastTitle}</span>
          {forecastSub ? <span class="insights-sub">{forecastSub}</span> : null}
        </div>

        <div
          class="daily-grid"
          role="region"
          tabIndex={0}
          aria-label="Forecast days; swipe horizontally to see more"
        >
          {daily.map(function (day, idx) {
            var desc = describeWMO(day.weatherCode);
            var feelsLikeHigh =
              typeof day.feelsLikeHighC === 'number'
                ? formatTemp(day.feelsLikeHighC, props.units)
                : '—';
            var feelsLikeLow =
              typeof day.feelsLikeLowC === 'number'
                ? formatTemp(day.feelsLikeLowC, props.units)
                : '—';
            var leftPct = Math.round(((day.lowC - forecastMin) / forecastSpan) * 100);
            var widthPct = Math.max(
              14,
              Math.round(((day.highC - day.lowC) / forecastSpan) * 100)
            );
            if (leftPct + widthPct > 100) {
              widthPct = 100 - leftPct;
            }

            var precipAmt = '';
            if (typeof day.precipSumMm === 'number' && day.precipSumMm > 0) {
              if (props.units === 'F') {
                var inches = day.precipSumMm / 25.4;
                if (inches >= 0.05) {
                  precipAmt = inches.toFixed(1) + '"';
                }
              } else if (day.precipSumMm >= 0.5) {
                precipAmt =
                  day.precipSumMm >= 10
                    ? String(Math.round(day.precipSumMm)) + 'mm'
                    : day.precipSumMm.toFixed(1) + 'mm';
              }
            }
            var showProb =
              day.precipProbMax >= 20 || (Boolean(precipAmt) && day.precipProbMax > 0);
            var precipText = showProb
              ? String(day.precipProbMax) + '%' + (precipAmt ? ' · ' + precipAmt : '')
              : precipAmt || '\u00A0';

            return (
              <div class="daily-col" key={day.date}>
                <div class={idx === 0 ? 'daily-day daily-day-today' : 'daily-day'}>
                  {formatWeekdayFromISO(day.date, idx === 0)}
                </div>
                <div class="daily-icon-wrap">
                  <WeatherIcon kind={desc.kind} isDay={true} size={28} />
                </div>
                <div class="daily-precip">{precipText}</div>
                <div class="daily-bar-track">
                  <div
                    class="daily-bar-fill"
                    style={{
                      left: String(leftPct) + '%',
                      width: String(widthPct) + '%',
                    }}
                  />
                </div>
                <div class="daily-temps">
                  <span class="daily-low">{formatTemp(day.lowC, props.units)}</span>
                  <span class="daily-temp-sep" aria-hidden="true">/</span>
                  <span class="daily-high">{formatTemp(day.highC, props.units)}</span>
                </div>
                <div
                  class="daily-feels"
                  title={'Feels-like high ' + feelsLikeHigh + ', low ' + feelsLikeLow}
                >
                  <span class="daily-feels-label">Feels</span>
                  {feelsLikeHigh}
                  <span class="daily-temp-sep" aria-hidden="true">/</span>
                  {feelsLikeLow}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div class="insights-card insights-atmosphere">
        <div class="insights-header">
          <span class="insights-title">Air &amp; Conditions</span>
          {conditionsSummary ? (
            <span class="insights-sub">{conditionsSummary}</span>
          ) : null}
        </div>

        <div class="atmos-metrics">
          <div class="atmos-metric-box">
            <div class="atmos-metric-label">Air Quality</div>
            {aqiVal !== null && aqiDesc ? (
              <div class="atmos-metric-value-row">
                <span
                  class="metric-dot"
                  style={{ backgroundColor: aqiDesc.color }}
                />
                <span class="atmos-metric-num">{aqiVal}</span>
                <span class="atmos-metric-tag">{aqiDesc.label}</span>
              </div>
            ) : (
              <div class="atmos-metric-value-row">
                <span class="atmos-metric-tag">Unavailable</span>
              </div>
            )}
          </div>

          <div class="atmos-metric-divider" />

          <div class="atmos-metric-box">
            <div class="atmos-metric-label">
              PM2.5
              <span class="atmos-metric-inline-sub"> µg/m³</span>
            </div>
            {pm25Text !== null && pm25Desc ? (
              <div class="atmos-metric-value-row">
                <span
                  class="metric-dot"
                  style={{ backgroundColor: pm25Desc.color }}
                />
                <span class="atmos-metric-num">{pm25Text}</span>
                <span class="atmos-metric-tag">{pm25Desc.label}</span>
              </div>
            ) : (
              <div class="atmos-metric-value-row">
                <span class="atmos-metric-tag">—</span>
              </div>
            )}
          </div>
        </div>

        <div class="daylight-block">
          <div class="daylight-row">
            <div class="daylight-item">
              <span class="daylight-item-label">
                {showUV ? 'UV Index' : 'Dew Point'}
              </span>
              {showUV ? (
                uvVal !== null && uvDesc ? (
                  <span class="daylight-item-value daylight-item-value-rated">
                    <span
                      class="daylight-metric-dot"
                      style={{ backgroundColor: uvDesc.color }}
                    />
                    <span>{Math.round(uvVal)}</span>
                    <span class="daylight-item-tag">{uvDesc.label}</span>
                  </span>
                ) : (
                  <span class="daylight-item-value">—</span>
                )
              ) : dewVal !== null && dewDesc ? (
                <span class="daylight-item-value daylight-item-value-rated">
                  <span
                    class="daylight-metric-dot"
                    style={{ backgroundColor: dewDesc.color }}
                  />
                  <span>{formatTemp(dewVal, props.units)}</span>
                  <span class="daylight-item-tag">{dewDesc.label}</span>
                </span>
              ) : (
                <span class="daylight-item-value">—</span>
              )}
            </div>
            <div class="daylight-item">
              <span class="daylight-item-label">Wind</span>
              <span class="daylight-item-value">
                {formatWind(weather.windKmh, props.units)}
              </span>
            </div>
            <div
              class={
                todayStat ? 'daylight-item' : 'daylight-item daylight-item-right'
              }
            >
              <span class="daylight-item-label">Humidity</span>
              <span class="daylight-item-value">
                {String(weather.humidity) + '%'}
              </span>
            </div>
            {todayStat ? (
              <div class="daylight-item daylight-item-right">
                <span class="daylight-item-label">{todayStat.label}</span>
                <span class="daylight-item-value">{todayStat.value}</span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
