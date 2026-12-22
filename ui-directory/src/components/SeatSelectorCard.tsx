import React from 'react';

export interface SeatSelectorCardProps {
  selectedSeat?: string;
  onSelectSeat?: (seat: string) => void;
  occupiedSeats?: string[];
  rows?: number[];
  leftColumns?: string[];
  rightColumns?: string[];
  className?: string;
}

const DEFAULT_OCCUPIED = ['11B', '11E', '12F', '13C', '13D'];
const DEFAULT_ROWS = [11, 12, 13];
const DEFAULT_LEFT = ['A', 'B', 'C'];
const DEFAULT_RIGHT = ['D', 'E', 'F'];

export const SeatSelectorCard: React.FC<SeatSelectorCardProps> = ({
  selectedSeat = '12A',
  onSelectSeat,
  occupiedSeats = DEFAULT_OCCUPIED,
  rows = DEFAULT_ROWS,
  leftColumns = DEFAULT_LEFT,
  rightColumns = DEFAULT_RIGHT,
  className = '',
}) => {
  const occupiedSet = new Set(occupiedSeats);

  const renderSeatButton = (seatId: string) => {
    const isOccupied = occupiedSet.has(seatId);
    const isSelected = selectedSeat === seatId;
    const stateClass = isSelected
      ? 'seat-btn--selected'
      : isOccupied
        ? 'seat-btn--occupied'
        : 'seat-btn--available';

    return (
      <button
        key={seatId}
        type="button"
        disabled={isOccupied}
        aria-label={`Seat ${seatId}${isOccupied ? ', occupied' : isSelected ? ', selected' : ', available'}`}
        aria-pressed={isSelected}
        className={`seat-btn ${stateClass}`}
        onClick={() => {
          if (!isOccupied) onSelectSeat?.(seatId);
        }}
      >
        {isSelected && (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="seat-btn__check"
            aria-hidden="true"
          >
            <path
              d="M5.5 12.6L10 17L18.8 7.6"
              stroke="currentColor"
              strokeWidth="3.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>
    );
  };

  return (
    <div className={`ui-card-frame ${className}`.trim()}>
      <section
        className="ui-card ui-card--1col seat-card"
        aria-label={`Seat selector, current seat ${selectedSeat}`}
      >
      <header className="seat-card__header">
        <span className="ui-mono-label seat-card__label">MY SEAT</span>
        <span className="seat-card__code">{selectedSeat}</span>
      </header>

      <div className="seat-card__grid" role="group" aria-label="Cabin seats">
        {rows.map((row) => (
          <React.Fragment key={row}>
            {leftColumns.map((col) => renderSeatButton(`${row}${col}`))}
            <span className="seat-card__row-num" aria-hidden="true">
              {row}
            </span>
            {rightColumns.map((col) => renderSeatButton(`${row}${col}`))}
          </React.Fragment>
        ))}

        {/* Column letters footer */}
        {leftColumns.map((col) => (
          <span key={`col-${col}`} className="seat-card__col-label" aria-hidden="true">
            {col}
          </span>
        ))}
        <span aria-hidden="true" />
        {rightColumns.map((col) => (
          <span key={`col-${col}`} className="seat-card__col-label" aria-hidden="true">
            {col}
          </span>
        ))}
      </div>
      </section>
    </div>
  );
};
