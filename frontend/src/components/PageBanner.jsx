export default function PageBanner({ image, eyebrow, title }) {
  return (
    <div className="relative bg-[#151515] text-white">
      <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-black/65" />
      <div className="relative mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#d1b56d]">{eyebrow}</p>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl">{title}</h1>
      </div>
    </div>
  )
}
