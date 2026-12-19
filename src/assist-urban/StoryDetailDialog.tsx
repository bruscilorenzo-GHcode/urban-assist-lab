import { useEffect, useMemo, useState } from 'react'
import type { PublishedStory } from './story.js'
import type { Strings, UiLang } from './i18n'
import type { StoryPalette } from './dominant-color'
import { themeLabel } from './story-themes'

interface Props {
  story: PublishedStory
  t: Strings
  ui: UiLang
  palette?: StoryPalette | null
  canDelete?: boolean
  deleting?: boolean
  onDelete?: () => void
  onClose: () => void
}

interface DetailTab {
  code: string
  label: string
  text: string
  available: boolean
  original: boolean
}

export default function StoryDetailDialog({ story, t, ui, palette, canDelete, deleting, onDelete, onClose }: Props) {
  const originalCode = story.lang === 'en' ? 'en' : story.lang === 'fr' ? 'fr' : 'it'
  const tabs = useMemo<DetailTab[]>(() => {
    const codes = ['it', 'en', 'ar']
    if (!codes.includes(originalCode)) codes.unshift(originalCode)
    return codes.map((code) => {
      const original = code === originalCode
      const text = original ? story.text : story.translations?.[code as 'it' | 'en' | 'ar'] ?? ''
      return {
        code,
        label: code.toUpperCase(),
        text,
        available: typeof text === 'string' && text.trim().length > 0,
        original,
      }
    })
  }, [originalCode, story.text, story.translations])

  const initial = useMemo(() => {
    if (ui === 'en') {
      const en = tabs.find((tab) => tab.code === 'en' && tab.available)
      if (en) return en.code
    }
    const original = tabs.find((tab) => tab.original && tab.available)
    if (original) return original.code
    return tabs.find((tab) => tab.available)?.code ?? originalCode
  }, [originalCode, tabs, ui])
  const [activeCode, setActiveCode] = useState(initial)
  const active = tabs.find((tab) => tab.code === activeCode && tab.available) ?? tabs.find((tab) => tab.available) ?? tabs[0]!
  const lines = active.text.split('\n')
  const title = lines.length > 1 ? lines[0]!.trim() : ''
  const body = lines.length > 1 ? lines.slice(1).join('\n').trim() : active.text
  const images = story.media.filter((media) => media.kind === 'image')
  const others = story.media.filter((media) => media.kind !== 'image')
  const rtl = active.code === 'ar'

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="au-detail-backdrop"
      data-testid="story-detail"
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <article className="au-detail" role="dialog" aria-modal="true" aria-label={title || t.detailOpen}>
        <header className="au-detail-head">
          <div className="au-detail-langs" role="tablist" aria-label={t.detailLanguages}>
            {tabs.map((tab) => (
              <button
                key={tab.code}
                type="button"
                role="tab"
                aria-selected={tab.code === active.code}
                disabled={!tab.available}
                title={tab.available ? undefined : t.detailTranslationMissing}
                data-testid={`detail-lang-${tab.code}`}
                className={`au-chip${tab.code === active.code ? ' on' : ''}`}
                onClick={() => setActiveCode(tab.code)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="au-wall-id">
            {active.original ? t.detailOriginal : t.detailTranslation}
          </span>
          <button type="button" className="au-chip au-detail-close" data-testid="detail-close" onClick={onClose}>
            {t.detailClose}
          </button>
        </header>

        {images.length > 0 && (
          <div className="au-detail-media">
            {images.map((media, index) => (
              <figure
                key={media.id}
                className="au-detail-photo-wrap"
                style={index === 0 && palette
                  ? { borderColor: palette.dominant, background: palette.palette[1] ?? palette.dominant }
                  : undefined}
              >
                <img
                  className="au-detail-photo"
                  src={`/api/media?id=${media.id}`}
                  alt={t.detailPhoto}
                  loading="eager"
                />
              </figure>
            ))}
          </div>
        )}

        <div className="au-detail-body">
          {title && <h3 className="au-detail-title" data-testid="detail-title">{title}</h3>}
          {!active.original && story.translations_status?.[active.code as 'it' | 'en' | 'ar'] === 'unreviewed' && (
            <p className="au-warning" data-testid="translation-unreviewed">{t.detailTranslationUnreviewed}</p>
          )}
          <p
            className="au-detail-text"
            data-testid="detail-text"
            lang={active.code}
            dir={rtl ? 'rtl' : 'ltr'}
          >
            {body}
          </p>

          {others.length > 0 && (
            <div className="au-detail-media">
              {others.map((media) => (
                <a key={media.id} href={`/api/media?id=${media.id}`} target="_blank" rel="noreferrer">
                  {media.kind}
                </a>
              ))}
            </div>
          )}

          {palette && (
            <div className="au-detail-palette" aria-label={t.detailPalette}>
              <span className="au-wall-id">{t.detailPalette}</span>
              <span className="au-palette-dots">
                {palette.palette.map((color) => (
                  <i key={color} style={{ background: color }} title={color} />
                ))}
              </span>
            </div>
          )}

          {story.themes && story.themes.length > 0 && (
            <div className="au-detail-cats" data-testid="detail-themes">
              <span className="au-wall-id">{t.detailThemesLabel}</span>
              <div className="au-detail-cat-chips">
                {story.themes.map((value) => (
                  <span key={value} className="au-cat-chip on">{themeLabel(value, ui)}</span>
                ))}
              </div>
            </div>
          )}

          {(story.chapter || story.area) && (
            <p className="au-meta" data-testid="detail-chapter-area">
              {story.chapter ? `${story.chapter} · ` : ''}{story.area ?? ''}
            </p>
          )}
          <p className="au-meta" data-testid="detail-area">
            {story.geo ? story.geo.index : t.noGeo} · {t.anonymous}: {story.author_pseudonym}
          </p>
          <p className="au-hint">{t.privacy}</p>
          {canDelete && onDelete && (
            <button type="button" className="au-chip au-delete" disabled={deleting} onClick={onDelete}>
              {deleting ? t.deleting : t.deleteStory}
            </button>
          )}
        </div>
      </article>
    </div>
  )
}
