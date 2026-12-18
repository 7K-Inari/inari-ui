export function Slot({ name }: { name: string }) {
  return <div data-inari-slot={name}>Compatible {name}</div>;
}
