package main

import (
	"strings"
	"time"

	tea "github.com/charmbracelet/bubbletea"
	"github.com/charmbracelet/lipgloss"
)

// Layout constants, in terminal cells. They match the Sunset night board at
// 80×24: a 70-wide column framed by two thin "construction lines".
const (
	columnWidth = 70
	textInset   = 2
	frameEvery  = 300 * time.Millisecond // 8 frames ≈ one 2.4 s moon loop
)

type tickMsg time.Time

type model struct {
	s      styles
	width  int
	height int
	frame  int
	now    time.Time
	zone   *time.Location
}

func newModel(r *lipgloss.Renderer) model {
	zone, err := time.LoadLocation(clockZone)
	if err != nil {
		zone = time.FixedZone("IST", 5*60*60+30*60)
	}
	return model{s: newStyles(r), width: 80, height: 24, now: time.Now(), zone: zone}
}

func tick() tea.Cmd {
	return tea.Tick(frameEvery, func(t time.Time) tea.Msg { return tickMsg(t) })
}

func (m model) Init() tea.Cmd { return tick() }

func (m model) Update(msg tea.Msg) (tea.Model, tea.Cmd) {
	switch msg := msg.(type) {
	case tea.WindowSizeMsg:
		m.width, m.height = msg.Width, msg.Height
	case tickMsg:
		m.frame = (m.frame + 1) % frames
		m.now = time.Time(msg)
		return m, tick()
	case tea.KeyMsg:
		switch msg.String() {
		case "q", "esc", "ctrl+c":
			return m, tea.Quit
		}
	}
	return m, nil
}

// column works out where the two construction lines sit for this width.
func (m model) column() (left, right int) {
	if m.width >= columnWidth+4 {
		left = (m.width - columnWidth) / 2
		return left, left + columnWidth - 1
	}
	return 0, m.width - 1 // narrow window: lines hug the edges
}

func (m model) View() string {
	s := m.s
	w := m.width
	left, right := m.column()
	textStart := left + textInset
	textWidth := right - textStart - 1

	// A row of the column: line │ text … │ line.
	framed := func(content string) []string {
		var out []string
		wrapped := lipgloss.NewStyle().Width(textWidth).Render(content)
		for _, ln := range strings.Split(wrapped, "\n") {
			ln = strings.TrimRight(ln, " ")
			gap := right - textStart - lipgloss.Width(ln)
			out = append(out,
				strings.Repeat(" ", left)+s.line.Render("│")+
					strings.Repeat(" ", textStart-left-1)+ln+
					strings.Repeat(" ", max(0, gap))+s.line.Render("│"))
		}
		return out
	}
	blank := func() []string { return framed("") }
	rule := func() []string {
		var b strings.Builder
		for x := 0; x < w; x++ {
			if x == left || x == right {
				b.WriteString("┼")
			} else {
				b.WriteString("─")
			}
		}
		return []string{s.line.Render(b.String())}
	}

	var rows []string
	add := func(r []string) { rows = append(rows, r...) }

	// The scene needs the full 24 rows; on short windows it steps aside.
	if m.height >= 24 && w >= 40 {
		rows = append(rows, renderScene(s, w, m.frame)...)
	}

	add(framed(s.name.Render(name)))
	add(framed(s.muted.Render(tagline) + m.rainbowWord()))
	add(blank())
	add(rule())
	add(blank())
	add(framed(s.body.Render(introLine1)))
	add(framed(s.muted.Render(introLine2a) + s.bold.Render(introLine2b) + s.muted.Render(introLine2c)))
	add(blank())
	add(rule())
	add(blank())
	add(framed(s.muted.Render(browserLabel) +
		link(websiteURL, s.link.Render(websiteText)) + s.arrow.Render("↗") +
		s.sep.Render("  │  ") +
		link(resumeURL, s.link.Render(resumeText)) + s.arrow.Render("↗")))
	add(blank())
	add(framed(s.hand.Render("◷  It’s " + m.clock() + " here in " + clockCity)))
	add(blank())
	add(rule())

	heart := strings.SplitN(footer, "♥", 2)
	foot := s.faint.Render(heart[0]) + s.heart.Render("♥")
	if len(heart) > 1 {
		foot += s.faint.Render(heart[1])
	}
	rows = append(rows, strings.Repeat(" ", textStart)+foot)

	return strings.Join(rows, "\n")
}

// rainbowWord colours "imagination." letter by letter, like the website.
func (m model) rainbowWord() string {
	stops := m.s.p.rainbow
	letters := []rune(rainbow)
	var b strings.Builder
	for i, ch := range letters {
		t := float64(i) / float64(len(letters)-1) * float64(len(stops)-1)
		a := min(int(t), len(stops)-2)
		c := mix(hex(stops[a]), hex(stops[a+1]), t-float64(a))
		b.WriteString(m.s.r.NewStyle().Foreground(lipgloss.Color(c.String())).Render(string(ch)))
	}
	return b.String()
}

// clock gives Mumbai time the way the website writes it: "3:48 am".
func (m model) clock() string {
	return strings.ToLower(m.now.In(m.zone).Format("3:04 PM"))
}

// link makes text clickable in terminals that support OSC 8 hyperlinks;
// elsewhere it shows as plain text.
func link(url, text string) string {
	if url == "" {
		return text
	}
	return "\x1b]8;;" + url + "\x1b\\" + text + "\x1b]8;;\x1b\\"
}
