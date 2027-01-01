import type { FlightBox, JournalFoot } from "@/types/welcome.type";

// How far the reader's eye is, in pixels: further while the journal is small and far away.
const FAR = 4000;
const NEAR = 1600;
// A notebook this thick is right seen from its side, and heavy standing up.
const THINNER = 0.4;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

// Where a point of the journal is seen once lying, both from the middle of its cover.
function seen(foot: JournalFoot, x: number, y: number, z: number) {
  const [turn, tilt] = [radians(foot.turn), radians(foot.tilt)];
  const across = x * Math.cos(turn) - y * Math.sin(turn);
  const along = x * Math.sin(turn) + y * Math.cos(turn);
  const closer = FAR / (FAR - (along * Math.sin(tilt) + z * Math.cos(tilt)));
  return { x: across * closer, y: (along * Math.cos(tilt) - z * Math.sin(tilt)) * closer };
}

// A journal's way from where it lies, in its `picture` in the room, to stand in the middle of
// the window, where its `cover` is in the `notebook`. It starts with its foot exactly over the
// picture's, so they are the same book, and has the thickness that takes.
export function journalFlight(picture: FlightBox, foot: JournalFoot, cover: FlightBox, notebook: FlightBox) {
  const middle = { x: cover.left + cover.width / 2, y: cover.top + cover.height / 2 };
  const [side, end] = [cover.width / 2, cover.height / 2];
  const [left, right] = [seen(foot, -side, end, 0), seen(foot, side, end, 0)];
  const scale = ((foot.right - foot.left) * picture.width) / (right.x - left.x);
  const thickness = (foot.thick * picture.height) / scale / (seen(foot, 0, end, -1).y - seen(foot, 0, end, 0).y);
  const rests = seen(foot, -side, end, -thickness);
  const x = picture.left + foot.left * picture.width - middle.x - left.x * scale;
  const y = picture.top + foot.bottom * picture.height - middle.y - rests.y * scale;
  return {
    origin: `${(middle.x - notebook.left).toFixed(1)}px ${(middle.y - notebook.top).toFixed(1)}px`,
    thickness,
    frames: [
      `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(4)}) perspective(${FAR}px) rotateX(${foot.tilt}deg) rotateZ(${foot.turn}deg) scaleZ(1)`,
      `translate(0px, 0px) scale(1) perspective(${NEAR}px) rotateX(0deg) rotateZ(0deg) scaleZ(${THINNER})`,
    ].map((transform) => ({ transform })),
  };
}
