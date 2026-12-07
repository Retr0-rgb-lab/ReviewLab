// Pure text formatting helpers for EditBoard.
// Supports toggling inline wrappers (**bold**, *italic*, __underline__, ~~strike~~),
// bullet/numbered lists, clearing formatting, and detecting active marks at the caret.

function clamp(value, min, max) {
    if (!Number.isFinite(value)) return max
    return Math.min(max, Math.max(min, value))
}

function lineSpan(value, lo, hi) {
    const length = value.length
    const lineStart = lo === 0 ? 0 : value.lastIndexOf('\n', lo - 1) + 1
    const anchor = hi > lo ? hi - 1 : lo
    const breakAt = value.indexOf('\n', anchor)
    const lineEnd = breakAt === -1 ? length : breakAt
    return { lineStart, lineEnd, lines: value.slice(lineStart, lineEnd).split('\n') }
}

export function toggleWrap(value, start, end, open, close) {
    const text = typeof value === 'string' ? value : ''
    const length = text.length
    const lo = clamp(Math.min(start, end), 0, length)
    const hi = clamp(Math.max(start, end), 0, length)
    const openLen = open.length
    const closeLen = close.length

    if (
        lo >= openLen
        && hi + closeLen <= length
        && text.slice(lo - openLen, lo) === open
        && text.slice(hi, hi + closeLen) === close
    ) {
        const before = text.slice(0, lo - openLen)
        const middle = text.slice(lo, hi)
        const after = text.slice(hi + closeLen)
        return {
            value: before + middle + after,
            start: lo - openLen,
            end: hi - openLen,
        }
    }

    const selected = text.slice(lo, hi)
    if (
        selected.length >= openLen + closeLen
        && selected.startsWith(open)
        && selected.endsWith(close)
    ) {
        const inner = selected.slice(openLen, selected.length - closeLen)
        return {
            value: text.slice(0, lo) + inner + text.slice(hi),
            start: lo,
            end: lo + inner.length,
        }
    }

    return {
        value: text.slice(0, lo) + open + selected + close + text.slice(hi),
        start: lo + openLen,
        end: lo + openLen + selected.length,
    }
}

export function toggleBulletList(value, start, end) {
    const text = typeof value === 'string' ? value : ''
    const length = text.length
    const lo = clamp(Math.min(start, end), 0, length)
    const hi = clamp(Math.max(start, end), 0, length)
    const { lineStart, lineEnd, lines } = lineSpan(text, lo, hi)
    const allBullet = lines.every((line) => line.startsWith('- '))

    let pos = lineStart
    let shiftLo = 0
    let shiftHi = 0

    const nextLines = lines.map((line) => {
        const begins = pos
        pos += line.length + 1
        if (allBullet) {
            const stripped = line.slice(2)
            if (begins < lo) shiftLo -= Math.min(2, lo - begins)
            if (begins < hi) shiftHi -= Math.min(2, hi - begins)
            return stripped
        }
        const numMatch = line.match(/^\d+\.\s+/)
        if (numMatch) {
            const cut = numMatch[0].length
            const delta = 2 - cut
            if (begins <= lo) shiftLo += delta
            if (begins <= hi) shiftHi += delta
            return `- ${line.slice(cut)}`
        }
        if (line.startsWith('- ')) return line
        if (begins <= lo) shiftLo += 2
        if (begins <= hi) shiftHi += 2
        return `- ${line}`
    })

    const nextValue = text.slice(0, lineStart) + nextLines.join('\n') + text.slice(lineEnd)
    const nextLo = clamp(lo + shiftLo, 0, nextValue.length)
    const nextHi = clamp(Math.max(nextLo, hi + shiftHi), 0, nextValue.length)
    return { value: nextValue, start: nextLo, end: nextHi }
}

export function toggleNumberedList(value, start, end) {
    const text = typeof value === 'string' ? value : ''
    const length = text.length
    const lo = clamp(Math.min(start, end), 0, length)
    const hi = clamp(Math.max(start, end), 0, length)
    const { lineStart, lineEnd, lines } = lineSpan(text, lo, hi)
    const allNumbered = lines.every((line) => /^\d+\.\s+/.test(line))

    let pos = lineStart
    let shiftLo = 0
    let shiftHi = 0

    const nextLines = lines.map((line, index) => {
        const begins = pos
        pos += line.length + 1
        const numMatch = line.match(/^\d+\.\s+/)
        if (allNumbered && numMatch) {
            const cut = numMatch[0].length
            if (begins < lo) shiftLo -= Math.min(cut, lo - begins)
            if (begins < hi) shiftHi -= Math.min(cut, hi - begins)
            return line.slice(cut)
        }
        const prefix = `${index + 1}. `
        if (numMatch) {
            const cut = numMatch[0].length
            const delta = prefix.length - cut
            if (begins <= lo) shiftLo += delta
            if (begins <= hi) shiftHi += delta
            return `${prefix}${line.slice(cut)}`
        }
        if (line.startsWith('- ')) {
            const delta = prefix.length - 2
            if (begins <= lo) shiftLo += delta
            if (begins <= hi) shiftHi += delta
            return `${prefix}${line.slice(2)}`
        }
        if (begins <= lo) shiftLo += prefix.length
        if (begins <= hi) shiftHi += prefix.length
        return `${prefix}${line}`
    })

    const nextValue = text.slice(0, lineStart) + nextLines.join('\n') + text.slice(lineEnd)
    const nextLo = clamp(lo + shiftLo, 0, nextValue.length)
    const nextHi = clamp(Math.max(nextLo, hi + shiftHi), 0, nextValue.length)
    return { value: nextValue, start: nextLo, end: nextHi }
}

function stripInlineMarks(fragment) {
    return fragment
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/__([^_]+)__/g, '$1')
        .replace(/~~([^~]+)~~/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
}

export function clearFormatting(value, start, end) {
    const text = typeof value === 'string' ? value : ''
    const length = text.length
    const lo = clamp(Math.min(start, end), 0, length)
    const hi = clamp(Math.max(start, end), 0, length)

    if (lo === hi) {
        const { lineStart, lineEnd, lines } = lineSpan(text, lo, hi)
        const line = lines[0] || ''
        const cleanedLine = stripInlineMarks(line.replace(/^(-\s+|\d+\.\s+)/, ''))
        const nextValue = text.slice(0, lineStart) + cleanedLine + text.slice(lineEnd)
        const caret = clamp(lineStart + Math.min(lo - lineStart, cleanedLine.length), 0, nextValue.length)
        return { value: nextValue, start: caret, end: caret }
    }

    const { lineStart, lineEnd, lines } = lineSpan(text, lo, hi)
    const cleanedBlock = lines
        .map((line) => stripInlineMarks(line.replace(/^(-\s+|\d+\.\s+)/, '')))
        .join('\n')
    const nextValue = text.slice(0, lineStart) + cleanedBlock + text.slice(lineEnd)
    return {
        value: nextValue,
        start: lineStart,
        end: lineStart + cleanedBlock.length,
    }
}

function hasInlineMarkAt(text, lo, hi, delimiter) {
    const len = delimiter.length
    if (
        lo >= len
        && hi + len <= text.length
        && text.slice(lo - len, lo) === delimiter
        && text.slice(hi, hi + len) === delimiter
    ) {
        if (delimiter === '*' && (text[lo - 2] === '*' || text[hi + 1] === '*')) {
            return false
        }
        return true
    }

    const selected = text.slice(lo, hi)
    if (selected.length >= len * 2 && selected.startsWith(delimiter) && selected.endsWith(delimiter)) {
        if (delimiter === '*' && selected.startsWith('**')) {
            return false
        }
        return true
    }

    if (lo !== hi) {
        return false
    }

    const lineStart = lo === 0 ? 0 : text.lastIndexOf('\n', lo - 1) + 1
    const breakAt = text.indexOf('\n', lo)
    const lineEnd = breakAt === -1 ? text.length : breakAt
    const line = text.slice(lineStart, lineEnd)
    const offset = lo - lineStart

    if (delimiter === '*') {
        let count = 0
        let i = 0
        while (i < offset) {
            if (line[i] === '*') {
                if (line[i + 1] === '*') {
                    i += 2
                    continue
                }
                count += 1
            }
            i += 1
        }
        if (count % 2 === 0) return false
        let j = offset
        while (j < line.length) {
            if (line[j] === '*') {
                if (line[j + 1] === '*') {
                    j += 2
                    continue
                }
                return true
            }
            j += 1
        }
        return false
    }

    let beforeCount = 0
    let idx = 0
    while (idx <= offset - len) {
        if (line.startsWith(delimiter, idx)) {
            beforeCount += 1
            idx += len
        } else {
            idx += 1
        }
    }
    if (beforeCount % 2 === 0) return false
    return line.indexOf(delimiter, offset) !== -1
}

export function detectActiveMarks(value, start, end) {
    const text = typeof value === 'string' ? value : ''
    const length = text.length
    const lo = clamp(Math.min(start ?? length, end ?? length), 0, length)
    const hi = clamp(Math.max(start ?? length, end ?? length), 0, length)
    const { lines } = lineSpan(text, lo, hi)

    return {
        bold: hasInlineMarkAt(text, lo, hi, '**'),
        italic: hasInlineMarkAt(text, lo, hi, '*'),
        underline: hasInlineMarkAt(text, lo, hi, '__'),
        strike: hasInlineMarkAt(text, lo, hi, '~~'),
        bullet: lines.length > 0 && lines.every((line) => line.startsWith('- ')),
        numbered: lines.length > 0 && lines.every((line) => /^\d+\.\s+/.test(line)),
    }
}
