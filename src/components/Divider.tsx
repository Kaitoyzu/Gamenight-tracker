/** Plain thin line. Same vertical footprint as the previous decorated divider. */
export function Divider() {
  return (
    <div className="my-7 flex h-3.5 items-center" role="separator">
      <i className="h-[3px] flex-1 bg-ink" />
    </div>
  );
}
