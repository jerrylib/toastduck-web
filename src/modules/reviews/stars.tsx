export function Star({ fill }: { fill: number }) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-block leading-none text-[#dce2e6]"
    >
      ★
      <span
        className="absolute inset-y-0 left-0 overflow-hidden text-[#dc9018]"
        style={{ width: `${Math.min(1, Math.max(0, fill)) * 100}%` }}
      >
        ★
      </span>
    </span>
  )
}

export default function Stars({ value }: { value: number }) {
  return (
    <span
      role="img"
      aria-label={`${value} out of 5 stars`}
      className="inline-flex gap-0.5"
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} fill={value - i} />
      ))}
    </span>
  )
}
