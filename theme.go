package main

import "github.com/charmbracelet/lipgloss"

// palette holds the text colours from the Sunset design. The night set is
// used on dark terminal themes, the day set on light ones. The terminal's own
// background is never painted, so the visitor's theme shows through.
type palette struct {
	ink, body, muted, faint, hand, line, accent, sep lipgloss.CompleteColor
	rainbow                                          []string
	dark                                             bool
}

var nightPalette = palette{
	ink:     lipgloss.CompleteColor{TrueColor: "#efeaff", ANSI256: "189", ANSI: "15"},
	body:    lipgloss.CompleteColor{TrueColor: "#c4bfe0", ANSI256: "146", ANSI: "7"},
	muted:   lipgloss.CompleteColor{TrueColor: "#a7a0cc", ANSI256: "146", ANSI: "7"},
	faint:   lipgloss.CompleteColor{TrueColor: "#8f88b8", ANSI256: "103", ANSI: "8"},
	hand:    lipgloss.CompleteColor{TrueColor: "#c4b3ff", ANSI256: "183", ANSI: "13"},
	line:    lipgloss.CompleteColor{TrueColor: "#1f1846", ANSI256: "236", ANSI: "8"},
	accent:  lipgloss.CompleteColor{TrueColor: "#b9a6ff", ANSI256: "141", ANSI: "13"},
	sep:     lipgloss.CompleteColor{TrueColor: "#4a4275", ANSI256: "60", ANSI: "8"},
	rainbow: []string{"#0f9f7f", "#c58f00", "#df3a83", "#8a55e6", "#2f7ee0"},
	dark:    true,
}

var dayPalette = palette{
	ink:    lipgloss.CompleteColor{TrueColor: "#1c1b1a", ANSI256: "234", ANSI: "0"},
	body:   lipgloss.CompleteColor{TrueColor: "#55514d", ANSI256: "239", ANSI: "8"},
	muted:  lipgloss.CompleteColor{TrueColor: "#7a7672", ANSI256: "243", ANSI: "8"},
	faint:  lipgloss.CompleteColor{TrueColor: "#8a8682", ANSI256: "245", ANSI: "8"},
	hand:   lipgloss.CompleteColor{TrueColor: "#4a4744", ANSI256: "238", ANSI: "0"},
	line:   lipgloss.CompleteColor{TrueColor: "#e8e6e3", ANSI256: "254", ANSI: "7"},
	accent: lipgloss.CompleteColor{TrueColor: "#6b4fd6", ANSI256: "98", ANSI: "5"},
	sep:    lipgloss.CompleteColor{TrueColor: "#d4d1cd", ANSI256: "252", ANSI: "7"},
	// The same rainbow, darkened so it stays readable on light backgrounds.
	rainbow: []string{"#127966", "#977000", "#a83466", "#6b48ab", "#2963aa"},
	dark:    false,
}

// styles are built per SSH session, because each visitor's terminal supports
// a different colour range. Lip Gloss turns the hex colours into the nearest
// colour that terminal can show.
type styles struct {
	r                                    *lipgloss.Renderer
	p                                    palette
	name, body, muted, faint, hand, line lipgloss.Style
	link, arrow, sep, heart, bold        lipgloss.Style
}

func newStyles(r *lipgloss.Renderer) styles {
	p := nightPalette
	if !r.HasDarkBackground() {
		p = dayPalette
	}
	c := func(col lipgloss.CompleteColor) lipgloss.Style { return r.NewStyle().Foreground(col) }
	return styles{
		r:     r,
		p:     p,
		name:  c(p.ink).Bold(true),
		bold:  c(p.ink).Bold(true),
		body:  c(p.body),
		muted: c(p.muted),
		faint: c(p.faint),
		hand:  c(p.hand),
		line:  c(p.line),
		link:  c(p.ink).Underline(true),
		arrow: c(p.accent),
		sep:   c(p.sep),
		heart: c(p.accent),
	}
}
