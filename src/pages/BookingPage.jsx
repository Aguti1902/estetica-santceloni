import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLang } from '../context/LanguageContext'
import './booking.css'

// La reserva va directa a la agenda del CRM de la clínica
const CRM_URL = (import.meta.env.VITE_CRM_URL || 'https://crm.esteticavela.com').replace(/\/$/, '')
const CLINIC = 'vela'
const DAYS_SHOWN = 21

const TXT = {
  es: {
    eyebrow: 'Reserva online',
    title: 'Reserva tu cita',
    subtitle: 'Elige el tratamiento, el día y la hora. Te confirmamos al momento por WhatsApp.',
    steps: ['Tratamiento', 'Día y hora', 'Tus datos'],
    pickService: '¿Qué tratamiento quieres?',
    medicina: 'Medicina estética', estetica: 'Estética',
    pickDay: 'Elige el día', pickTime: 'Elige la hora',
    noSlots: 'No quedan horas libres este día. Prueba con otro.',
    loadingSlots: 'Buscando horas libres…',
    change: 'Cambiar',
    name: 'Nombre y apellidos', phone: 'Teléfono (WhatsApp)', email: 'Email (opcional)', notes: '¿Algo que debamos saber? (opcional)',
    privacy: ['He leído y acepto la ', 'política de privacidad', '.'],
    marketing: 'Quiero recibir novedades y promociones por WhatsApp.',
    confirm: 'Confirmar reserva', sending: 'Reservando…',
    doneTitle: '¡Cita reservada!',
    doneText: (s, d, h) => `Te esperamos para tu ${s} el ${d} a las ${h}.`,
    doneWa: 'Te hemos enviado la confirmación por WhatsApp. Desde ahí puedes confirmar, cambiar o cancelar.',
    doneNoWa: 'Si necesitas cambiarla, llámanos o escríbenos por WhatsApp.',
    another: 'Reservar otra cita',
    error: 'No hemos podido cargar la reserva online.',
    errorHelp: 'Llámanos o escríbenos por WhatsApp y te buscamos hueco:',
    call: 'Llamar', whatsapp: 'WhatsApp',
    min: 'min', from: 'desde', free: 'Gratis',
    required: 'Escribe tu nombre y un teléfono válido, y acepta la política de privacidad.',
    weekdays: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
  },
  ca: {
    eyebrow: 'Reserva online',
    title: 'Reserva la teva cita',
    subtitle: 'Tria el tractament, el dia i l’hora. Et confirmem a l’instant per WhatsApp.',
    steps: ['Tractament', 'Dia i hora', 'Les teves dades'],
    pickService: 'Quin tractament vols?',
    medicina: 'Medicina estètica', estetica: 'Estètica',
    pickDay: 'Tria el dia', pickTime: 'Tria l’hora',
    noSlots: 'No queden hores lliures aquest dia. Prova’n un altre.',
    loadingSlots: 'Buscant hores lliures…',
    change: 'Canviar',
    name: 'Nom i cognoms', phone: 'Telèfon (WhatsApp)', email: 'Email (opcional)', notes: 'Alguna cosa que hàgim de saber? (opcional)',
    privacy: ['He llegit i accepto la ', 'política de privacitat', '.'],
    marketing: 'Vull rebre novetats i promocions per WhatsApp.',
    confirm: 'Confirmar reserva', sending: 'Reservant…',
    doneTitle: 'Cita reservada!',
    doneText: (s, d, h) => `T’esperem per al teu ${s} el ${d} a les ${h}.`,
    doneWa: 'T’hem enviat la confirmació per WhatsApp. Des d’allà pots confirmar, canviar o cancel·lar.',
    doneNoWa: 'Si l’has de canviar, truca’ns o escriu-nos per WhatsApp.',
    another: 'Reservar una altra cita',
    error: 'No hem pogut carregar la reserva online.',
    errorHelp: 'Truca’ns o escriu-nos per WhatsApp i et busquem forat:',
    call: 'Trucar', whatsapp: 'WhatsApp',
    min: 'min', from: 'des de', free: 'Gratuït',
    required: 'Escriu el teu nom i un telèfon vàlid, i accepta la política de privacitat.',
    weekdays: ['dg', 'dl', 'dt', 'dc', 'dj', 'dv', 'ds'],
  },
}

const TZ = 'Europe/Madrid'
const dateKey = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d)
const timeOf = (iso) => new Intl.DateTimeFormat('es-ES', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
const euro = (n, free = 'Gratis') => (n == null ? '' : Number(n) === 0 ? free : new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: Number(n) % 1 ? 2 : 0 }).format(n))

async function api(path, opts) {
  const res = await fetch(`${CRM_URL}/api/public/${path}`, opts)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) { const e = new Error(data.error || 'Error'); e.status = res.status; throw e }
  return data
}

export default function BookingPage() {
  const { lang, t: site } = useLang()
  const t = TXT[lang]
  const [params] = useSearchParams()
  const [clinic, setClinic] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [service, setService] = useState(null)
  const [day, setDay] = useState(null)
  const [slots, setSlots] = useState(null)
  const [slot, setSlot] = useState(null)
  const [form, setForm] = useState({ full_name: '', phone: '', email: '', notes: '', privacy: false, marketing: false, website: '' })
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)

  const days = useMemo(() => {
    const out = []
    const now = new Date()
    for (let i = 0; i < DAYS_SHOWN; i++) out.push(new Date(now.getTime() + i * 86400e3))
    return out
  }, [])

  useEffect(() => {
    let cancelled = false
    api(`clinic?clinic=${CLINIC}`)
      .then((c) => {
        if (cancelled) return
        setClinic(c)
        // ?tratamiento=higiene → lo deja elegido
        const want = (params.get('tratamiento') || '').toLowerCase()
        if (want) {
          const match = c.services.find((s) => s.name.toLowerCase().includes(want.replace(/-/g, ' ')))
          if (match) setService(match)
        }
      })
      .catch(() => { if (!cancelled) setLoadError(true) })
    return () => { cancelled = true }
  }, [params])

  useEffect(() => {
    if (!service || !day) return undefined
    let cancelled = false
    api(`slots?clinic=${CLINIC}&service=${service.id}&date=${dateKey(day)}`)
      .then((r) => { if (!cancelled) setSlots(r.slots) })
      .catch(() => { if (!cancelled) setSlots([]) })
    return () => { cancelled = true }
  }, [service, day])

  const chooseService = (s) => { setService(s); setDay(null); setSlots(null); setSlot(null) }
  const chooseDay = (d) => { setDay(d); setSlots(null); setSlot(null) }

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (form.full_name.trim().length < 3 || form.phone.replace(/\D/g, '').length < 9 || !form.privacy) return setError(t.required)
    setSending(true)
    try {
      const r = await api('book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clinic: CLINIC, service_id: service.id, starts_at: slot, ...form }),
      })
      setDone(r)
    } catch (err) {
      setError(err.message)
      if (err.status === 409) { setSlot(null); setSlots(null); setDay((d) => (d ? new Date(d) : d)) }
    }
    setSending(false)
  }

  const phone = site.topbar.phone
  const wa = site.topbar.whatsapp.replace(/\s/g, '')
  const step = !service ? 0 : !slot ? 1 : 2
  const fmtDay = (d) => new Intl.DateTimeFormat(lang === 'ca' ? 'ca-ES' : 'es-ES', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(d)

  return (
    <div className="bk">
      <header className="bk-hero">
        <p className="bk-eyebrow">{t.eyebrow}</p>
        <h1 className="section-title">{t.title}</h1>
        <p className="bk-sub">{t.subtitle}</p>
      </header>

      <div className="bk-wrap">
        {loadError ? (
          <div className="bk-card bk-fallback">
            <p className="bk-h">{t.error}</p>
            <p>{t.errorHelp}</p>
            <div className="bk-actions">
              <a className="btn-dark" href={`tel:+34${phone.replace(/\s/g, '')}`}>{t.call} · {phone}</a>
              <a className="btn-outline" href={`https://wa.me/34${wa}`} target="_blank" rel="noopener noreferrer">{t.whatsapp}</a>
            </div>
          </div>
        ) : done ? (
          <div className="bk-card bk-done" role="status">
            <div className="bk-check" aria-hidden="true">✓</div>
            <p className="bk-h">{t.doneTitle}</p>
            <p>{t.doneText(done.appointment.service, fmtDay(new Date(done.appointment.starts_at)), timeOf(done.appointment.starts_at))}</p>
            {done.clinic?.address && <p className="bk-muted">{done.clinic.name} · {done.clinic.address}</p>}
            <p className="bk-muted">{done.whatsapp ? t.doneWa : t.doneNoWa}</p>
            <button className="btn-outline" onClick={() => { setDone(null); chooseService(null); setForm((f) => ({ ...f, notes: '' })) }}>{t.another}</button>
          </div>
        ) : (
          <>
            <ol className="bk-steps" aria-label="Pasos">
              {t.steps.map((s, i) => <li key={s} className={i === step ? 'on' : i < step ? 'ok' : ''}><span>{i + 1}</span>{s}</li>)}
            </ol>

            {/* 1. Tratamiento */}
            <section className="bk-card">
              <div className="bk-row">
                <p className="bk-h">{t.pickService}</p>
                {service && <button className="bk-link" onClick={() => chooseService(null)}>{t.change}</button>}
              </div>
              {!clinic ? <div className="bk-loading" /> : service ? (
                <div className="bk-picked"><strong>{service.name}</strong><span>{service.duration} {t.min}{service.price != null ? ` · ${euro(service.price, t.free)}` : ''}</span></div>
              ) : (
                ['medicina', 'estetica'].filter((a) => clinic.services.some((s) => s.area === a)).map((area) => (
                  <div key={area} className="bk-group">
                    <p className="bk-area">{t[area]}</p>
                    <div className="bk-services">
                      {clinic.services.filter((s) => s.area === area).map((s) => (
                        <button key={s.id} className="bk-service" onClick={() => chooseService(s)}>
                          <strong>{s.name}</strong>
                          {s.description && <span className="bk-desc">{s.description}</span>}
                          <span className="bk-meta">{s.duration} {t.min}{s.price != null ? ` · ${euro(s.price, t.free)}` : ''}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </section>

            {/* 2. Día y hora */}
            {service && (
              <section className="bk-card">
                <div className="bk-row">
                  <p className="bk-h">{slot ? `${fmtDay(new Date(slot))} · ${timeOf(slot)}` : t.pickDay}</p>
                  {slot && <button className="bk-link" onClick={() => setSlot(null)}>{t.change}</button>}
                </div>
                {!slot && (
                  <>
                    <div className="bk-days" role="listbox" aria-label={t.pickDay}>
                      {days.map((d) => {
                        const on = day && dateKey(d) === dateKey(day)
                        const wd = new Date(dateKey(d) + 'T12:00:00Z').getUTCDay() || 7
                        const closed = clinic?.open_days && !clinic.open_days.includes(wd)
                        return (
                          <button key={dateKey(d)} role="option" aria-selected={on} disabled={closed} className={`bk-day ${on ? 'on' : ''}`} onClick={() => chooseDay(d)}>
                            <span>{t.weekdays[new Date(dateKey(d) + 'T12:00:00Z').getUTCDay()]}</span>
                            <strong>{Number(dateKey(d).slice(8))}</strong>
                          </button>
                        )
                      })}
                    </div>
                    {day && (
                      <div className="bk-times">
                        <p className="bk-area">{t.pickTime}</p>
                        {slots === null ? <p className="bk-muted">{t.loadingSlots}</p>
                          : slots.length === 0 ? <p className="bk-muted">{t.noSlots}</p>
                            : <div className="bk-grid">{slots.map((s) => <button key={s} className="bk-time" onClick={() => setSlot(s)}>{timeOf(s)}</button>)}</div>}
                      </div>
                    )}
                  </>
                )}
              </section>
            )}

            {/* 3. Datos */}
            {slot && (
              <form className="bk-card bk-form" onSubmit={submit} noValidate>
                <p className="bk-h">{t.steps[2]}</p>
                <label>{t.name}<input autoComplete="name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required /></label>
                <label>{t.phone}<input type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></label>
                <label>{t.email}<input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
                <label>{t.notes}<textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
                {/* Campo trampa para robots: oculto para las personas */}
                <input className="bk-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
                <label className="bk-chk"><input type="checkbox" checked={form.privacy} onChange={(e) => setForm({ ...form, privacy: e.target.checked })} />
                  <span>{t.privacy[0]}<Link to={lang === 'ca' ? '/politica-privacitat' : '/politica-privacidad'} target="_blank">{t.privacy[1]}</Link>{t.privacy[2]}</span></label>
                <label className="bk-chk"><input type="checkbox" checked={form.marketing} onChange={(e) => setForm({ ...form, marketing: e.target.checked })} /><span>{t.marketing}</span></label>
                {error && <p className="bk-error" role="alert">{error}</p>}
                <button className="btn-dark bk-submit" disabled={sending}>{sending ? t.sending : t.confirm}</button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  )
}
