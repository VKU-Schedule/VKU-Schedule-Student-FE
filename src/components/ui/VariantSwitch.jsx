import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

/*
 * TẠM THỜI — chỉ để user xem và chọn phương án thiết kế (UI V2).
 * Xoá file này và các phương án không chọn trước khi merge.
 *
 * Phương án lấy từ `?v=a|b|c` trên URL, nhớ trong localStorage theo từng trang.
 */
const VARIANTS = ['a', 'b', 'c']
const storageKey = (page) => `ui-v2-variant:${page}`

export const useDesignVariant = (page) => {
    const [params, setParams] = useSearchParams()
    const fromUrl = params.get('v')
    const [variant, setVariant] = useState(() => {
        if (VARIANTS.includes(fromUrl)) return fromUrl
        const saved = localStorage.getItem(storageKey(page))
        return VARIANTS.includes(saved) ? saved : 'a'
    })

    useEffect(() => {
        if (VARIANTS.includes(fromUrl) && fromUrl !== variant) setVariant(fromUrl)
    }, [fromUrl, variant])

    const choose = (next) => {
        setVariant(next)
        localStorage.setItem(storageKey(page), next)
        const nextParams = new URLSearchParams(params)
        nextParams.set('v', next)
        setParams(nextParams, { replace: true })
    }

    return [variant, choose]
}

const VariantSwitch = ({ label, variant, onChange, descriptions = {} }) => (
    <div className="variant-switch" role="group" aria-label={`Chọn phương án ${label}`}>
        <span className="variant-switch__label">Phương án {label}:</span>
        {VARIANTS.map((v) => (
            <button
                key={v}
                type="button"
                className={`variant-switch__btn${v === variant ? ' is-active' : ''}`}
                aria-pressed={v === variant}
                aria-label={`Phương án ${v.toUpperCase()}${descriptions[v] ? `: ${descriptions[v]}` : ''}`}
                onClick={() => onChange(v)}
            >
                {v.toUpperCase()}
            </button>
        ))}
        {descriptions[variant] && <span className="variant-switch__desc">{descriptions[variant]}</span>}
    </div>
)

export default VariantSwitch
