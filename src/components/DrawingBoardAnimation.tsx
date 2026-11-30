import './DrawingBoardAnimation.css';

const orbitAngles = [0, 45, 90, 135, 180, 225, 270, 315];

export default function DrawingBoardAnimation() {
  return (
    <div
      className="dba"
      role="img"
      aria-label="A revolving circular composition of orbital rings and teal and burgundy nodes"
    >
      <div className="dba-frame">
        <span className="dba-label dba-label-top" aria-hidden="true">
          TARKA / IDEAS IN MOTION
        </span>

        <span className="dba-label dba-label-bottom" aria-hidden="true">
          DESIGN · THINK · BUILD
        </span>

        <div className="dba-ring dba-ring-outer" aria-hidden="true">
          <span className="dba-node dba-node-one" />
          <span className="dba-node dba-node-two" />
        </div>

        <div className="dba-ring dba-ring-middle" aria-hidden="true">
          <span className="dba-node dba-node-three" />
          <span className="dba-node dba-node-four" />
        </div>

        <div className="dba-ring dba-ring-inner" aria-hidden="true">
          {orbitAngles.map((angle) => (
            <span
              key={angle}
              className="dba-spoke"
              style={{ transform: `rotate(${angle}deg)` }}
            >
              <span className="dba-spoke-node" />
            </span>
          ))}
        </div>

        <div className="dba-core" aria-hidden="true">
          <span className="dba-core-ring" />
          <span className="dba-core-dot" />
        </div>
      </div>
    </div>
  );
}
