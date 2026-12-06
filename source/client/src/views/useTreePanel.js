// The file tree panel: open, closing, and the beat it stays mounted while it leaves.

import { useEffect, useState } from 'react'

export function useTreePanel() {
    const [treeOpen, setTreeOpen] = useState(false)
    const [treeOn, setTreeOn] = useState(false)

    useEffect(() => {
        if (treeOpen || !treeOn) {
            return undefined
        }
        const timer = window.setTimeout(() => setTreeOn(false), 280)
        return () => window.clearTimeout(timer)
    }, [treeOpen, treeOn])

    function openTree() {
        setTreeOn(true)
        window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => setTreeOpen(true))
        })
    }

    function closeTree() {
        setTreeOpen(false)
    }

    function toggleTree() {
        if (treeOpen) {
            closeTree()
        } else {
            openTree()
        }
    }

    return { treeOpen, treeOn, openTree, closeTree, toggleTree }
}
