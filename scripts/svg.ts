import type { IconPathTuple, WeightDefinition } from '../src/core/types';

const commandArity: Readonly<Record<string, number>> = {
  A: 7,
  C: 6,
  H: 1,
  L: 2,
  M: 2,
  Q: 4,
  S: 4,
  T: 2,
  V: 1,
  Z: 0,
};

function isValidPathData(d: string): boolean {
  const trimmed = d.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, '');

  if (!trimmed || (trimmed[0] !== 'M' && trimmed[0] !== 'm')) {
    return false;
  }

  const wsp = /^[ \t\r\n]+/;
  const commaWsp = /^(?:[ \t\r\n]+,?[ \t\r\n]*|,[ \t\r\n]*)/;
  const num = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/;
  let index = 0;

  const skip = (pattern: RegExp) => {
    const match = pattern.exec(trimmed.slice(index));

    if (match) {
      index += match[0].length;
    }
  };

  while (index < trimmed.length) {
    const cmd = trimmed[index];
    const arity = commandArity[cmd.toUpperCase()];

    if (arity === undefined) {
      return false;
    }

    index += 1;
    skip(wsp);

    if (arity === 0) {
      continue;
    }

    let groups = 0;

    while (index < trimmed.length && commandArity[trimmed[index].toUpperCase()] === undefined) {
      if (groups > 0) {
        skip(commaWsp);
      }

      for (let arg = 0; arg < arity; arg += 1) {
        if (arg > 0) {
          skip(commaWsp);
        }

        const isFlag = (cmd === 'A' || cmd === 'a') && (arg === 3 || arg === 4);
        const match = isFlag ? /^[01]/.exec(trimmed.slice(index)) : num.exec(trimmed.slice(index));

        if (!match) {
          return false;
        }

        index += match[0].length;
      }

      groups += 1;
      skip(wsp);
    }

    if (groups === 0) {
      return false;
    }
  }

  return true;
}

// Match the complete core format. Sticky matches cannot skip unsupported XML.
export function parseSvg(svg: string, file: string): WeightDefinition {
  const header =
    /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 256 256"(?: fill="currentColor")?>[ \t\r\n]*/.exec(
      svg,
    );
  const path =
    /<path d="([Mm][MmZzLlHhVvCcSsQqTtAaEe0-9.,+ \t\r\n-]+)"(?: opacity="(0(?:\.\d+)?|1(?:\.0+)?)")?[ \t\r\n]*\/>[ \t\r\n]*/y;
  const paths: (string | IconPathTuple)[] = [];
  let offset = header?.[0].length ?? 0;

  while (header) {
    path.lastIndex = offset;
    const match = path.exec(svg);

    if (!match) {
      break;
    }

    const [, d, opacity] = match;

    if (!isValidPathData(d)) {
      throw new Error(`${file}: invalid SVG path data: ${d.slice(0, 80)}`);
    }

    paths.push(opacity === undefined ? d : [d, Number(opacity)]);
    offset = path.lastIndex;
  }

  if (!paths.length || svg.slice(offset) !== '</svg>') {
    throw new Error(`${file}: unsupported SVG at offset ${offset}: ${svg.slice(offset, offset + 80)}`);
  }

  return paths.length === 1 && typeof paths[0] === 'string' ? paths[0] : paths;
}
