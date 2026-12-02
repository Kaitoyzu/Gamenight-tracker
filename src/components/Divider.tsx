/** Thin line with a tail and a nose at the ends. */
export function Divider() {
  return (
    <div className="my-7 flex items-center" role="separator">
      <b className="h-1 w-[30px] -translate-y-1.5 -rotate-[25deg] rounded bg-ink" />
      <i className="h-[3px] flex-1 bg-ink" />
      <b className="h-3.5 w-[22px] rounded-full border-[3px] border-ink bg-brown" />
    </div>
  );
}
