import { useId, useMemo } from 'react';
import { findCity, getCities, getState, getStates } from '@vishivish18/india-states-cities';

const states = getStates();

export function IndiaLocationFields({
  city,
  state,
  onCityChange,
  onStateChange,
  required = false,
  className = ''
}) {
  const cityListId = `india-city-options-${useId().replace(/:/g, '')}`;
  const hintId = `${cityListId}-hint`;
  const selectedState = useMemo(() => (state ? getState(state) : undefined), [state]);
  const stateCode = selectedState?.code;
  const cityNames = useMemo(() => (stateCode ? getCities(stateCode) : []), [stateCode]);
  const cityValue = city || '';

  function normalizeCity() {
    if (!stateCode) {
      return;
    }

    const canonicalCity = findCity(stateCode, cityValue);
    if (canonicalCity && canonicalCity !== cityValue) {
      onCityChange(canonicalCity);
    }
  }

  return (
    <div className={`grid gap-4 sm:grid-cols-2 ${className}`.trim()}>
      <label className="block">
        <span className="mb-2 block text-sm font-semibold text-slate-700">State / Union territory</span>
        <select
          value={selectedState?.name || (state && !selectedState ? state : '')}
          onChange={event => {
            const nextState = event.target.value ? getState(event.target.value) : undefined;
            onStateChange(nextState?.name || '');
            onCityChange('');
          }}
          required={required}
          autoComplete="address-level1"
          className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
        >
          <option value="">Select a state or union territory</option>
          {state && !selectedState ? <option value={state}>{state} (saved value)</option> : null}
          {states.map(stateOption => (
            <option key={stateOption.code} value={stateOption.name}>
              {stateOption.name}
              {stateOption.type === 'union-territory' ? ' (UT)' : ''}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-2 block text-sm font-semibold text-slate-700">City or town</span>
        <input
          list={cityListId}
          value={cityValue}
          onChange={event => onCityChange(event.target.value)}
          onBlur={normalizeCity}
          placeholder={stateCode ? 'Search or enter a city' : 'Choose a state first'}
          required={required}
          autoComplete="address-level2"
          aria-describedby={hintId}
          className="w-full rounded-2xl border border-sand bg-mist px-4 py-3 outline-none"
        />
        <datalist id={cityListId}>
          {cityNames.map(cityName => (
            <option key={cityName} value={cityName} />
          ))}
        </datalist>
        <span id={hintId} className="mt-1 block text-xs text-slate-500">
          Suggestions cover cities and towns. You can enter smaller localities manually.{' '}
          <a
            href="https://github.com/dr5hn/countries-states-cities-database"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2"
          >
            Data by Darshan Gada & contributors (ODbL-1.0)
          </a>
        </span>
      </label>
    </div>
  );
}
