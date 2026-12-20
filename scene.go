package main

import (
	"fmt"
	"math"
	"math/rand"
	"strings"

	"github.com/charmbracelet/lipgloss"
	"github.com/muesli/termenv"
)

// The sunset lake from the design, drawn as pixel art. Each terminal cell
// holds two pixels (top and bottom) using the "▀" half block, so 8 rows of
// text give a 16-pixel-tall picture.

const (
	sceneRows   = 8
	scenePixels = sceneRows * 2
	horizon     = 9 // pixel row where the sky meets the lake
	frames      = 8 // animation loop length
)

type rgb struct{ r, g, b float64 }

func hex(s string) rgb {
	var r, g, b int
	fmt.Sscanf(strings.TrimPrefix(s, "#"), "%02x%02x%02x", &r, &g, &b)
	return rgb{float64(r), float64(g), float64(b)}
}

func (c rgb) String() string {
	cl := func(v float64) int { return int(math.Max(0, math.Min(255, math.Round(v)))) }
	return fmt.Sprintf("#%02x%02x%02x", cl(c.r), cl(c.g), cl(c.b))
}

func mix(a, b rgb, t float64) rgb {
	return rgb{a.r + (b.r-a.r)*t, a.g + (b.g-a.g)*t, a.b + (b.b-a.b)*t}
}

type stop struct {
	at float64
	c  rgb
}

func ramp(stops []stop, t float64) rgb {
	t = math.Max(0, math.Min(1, t))
	for i := 0; i < len(stops)-1; i++ {
		a, b := stops[i], stops[i+1]
		if t <= b.at {
			return mix(a.c, b.c, (t-a.at)/(b.at-a.at))
		}
	}
	return stops[len(stops)-1].c
}

type sceneTheme struct {
	sky                []stop
	hillFar, hillNear  rgb
	orb, glow          rgb
	lake, ripple       rgb
	fadeTo             rgb // roughly the terminal background
	orbX               float64
	orbY, orbR         float64
	lakeMix, lakeStep  float64
	streakMix, ripples float64
	stars, birds       bool
}

func night(w int) sceneTheme {
	return sceneTheme{
		sky:     []stop{{0, hex("#0e0a28")}, {0.55, hex("#1c1640")}, {1, hex("#3a2a66")}},
		hillFar: hex("#2a1d45"), hillNear: hex("#160f36"),
		orb: hex("#efeaff"), glow: hex("#8f88b8"),
		lake: hex("#0b0822"), ripple: hex("#8f88b8"),
		fadeTo: hex("#0f0f0e"),
		orbX:   math.Round(float64(w) * 0.725), orbY: 3, orbR: 2.2,
		lakeMix: 0.5, lakeStep: 0.05, streakMix: 0.7, ripples: 0.025,
		stars: true,
	}
}

func day(w int) sceneTheme {
	return sceneTheme{
		sky:     []stop{{0, hex("#7258cc")}, {0.35, hex("#9b80de")}, {0.7, hex("#e3a2c4")}, {1, hex("#ffc99c")}},
		hillFar: hex("#8a6fcf"), hillNear: hex("#5b43a8"),
		orb: hex("#fff3d1"), glow: hex("#ffd9ae"),
		lake: hex("#4a3a9a"), ripple: hex("#ffffff"),
		fadeTo: hex("#faf9f7"),
		orbX:   float64(w / 2), orbY: horizon, orbR: 4,
		lakeMix: 0.45, lakeStep: 0.04, streakMix: 0.75, ripples: 0.035,
		birds: true,
	}
}

// pixels returns the picture for one animation frame. A nil pixel means
// "leave the terminal's own background", used where the picture has faded out.
func pixels(w int, th sceneTheme, frame int) [][]*rgb {
	t := float64(frame) / frames
	stars := rand.New(rand.NewSource(11))                   // same every frame
	shimmer := rand.New(rand.NewSource(int64(100 + frame))) // changes per frame

	P := make([][]rgb, scenePixels)
	for y := range P {
		P[y] = make([]rgb, w)
	}
	ox, oy, r := th.orbX, th.orbY, th.orbR
	pulse := math.Sin(2 * math.Pi * t)

	// Sky, with the moon (or sun) and its breathing glow.
	for y := 0; y < horizon; y++ {
		for x := 0; x < w; x++ {
			c := ramp(th.sky, float64(y)/float64(horizon-1))
			d := math.Hypot(float64(x)-ox, (float64(y)-oy)*2)
			switch {
			case d <= r:
				c = th.orb
			case d <= r+2.2+0.6*pulse:
				c = mix(c, th.glow, (0.45+0.2*pulse)*(1-(d-r)/2.8))
			}
			P[y][x] = c
		}
	}

	// Two layers of hills.
	isHill := make([][]bool, horizon)
	for y := range isHill {
		isHill[y] = make([]bool, w)
	}
	for x := 0; x < w; x++ {
		fx := float64(x)
		far := horizon - 1 - int(1.0+1.0*math.Sin(fx/9.0)+0.9*math.Sin(fx/4.3+1))
		nearH := 2.0*math.Exp(-math.Pow((fx-8)/9, 2))*2 + 1.8*math.Exp(-math.Pow((fx-float64(w-8))/8, 2))*2
		near := horizon - int(math.Max(0, nearH))
		for y := max(0, far); y < horizon; y++ {
			inSun := math.Hypot(fx-ox, (float64(y)-oy)*2) <= r && y < horizon-1
			if !(th.birds && inSun) { // the day sun sits in front of the far hills
				P[y][x] = th.hillFar
				isHill[y][x] = true
			}
		}
		for y := max(0, near); y < horizon; y++ {
			P[y][x] = th.hillNear
			isHill[y][x] = true
		}
	}

	// The lake reflects the sky without stars or birds.
	clean := make([][]rgb, horizon)
	for y := range clean {
		clean[y] = append([]rgb(nil), P[y]...)
	}

	if th.stars {
		palette := []rgb{hex("#c4b3ff"), hex("#efeaff"), hex("#8f88b8")}
		for i := 0; i < 24; i++ {
			x, y := stars.Intn(w), stars.Intn(horizon-3)
			c, phase := palette[stars.Intn(len(palette))], stars.Float64()
			if math.Hypot(float64(x)-ox, (float64(y)-oy)*2) > r+3 && !isHill[y][x] {
				twinkle := 0.5 + 0.5*math.Sin(2*math.Pi*(t+phase))
				P[y][x] = mix(P[y][x], c, 0.35+0.65*twinkle)
			}
		}
	}
	if th.birds {
		ink := hex("#2a1d45")
		for _, b := range [][2]float64{{0.25, 2}, {0.31, 4}, {0.78, 3}} {
			bx, by := int(b[0]*float64(w)), int(b[1])
			shape := [][2]int{{0, 0}, {1, 1}, {2, 0}} // wings up
			if (frame/2)%2 == 1 {
				shape = [][2]int{{0, 1}, {1, 1}, {2, 1}} // wings level
			}
			for _, p := range shape {
				if bx+p[0] < w {
					P[by+p[1]][bx+p[0]] = ink
				}
			}
		}
	}

	// Lake: a darkened reflection, scattered ripples and a shimmering streak.
	for y := horizon; y < scenePixels; y++ {
		k := y - horizon
		for x := 0; x < w; x++ {
			P[y][x] = mix(clean[max(0, horizon-1-k)][x], th.lake, th.lakeMix+th.lakeStep*float64(k))
		}
		for x := 0; x < w; x++ {
			if shimmer.Float64() < th.ripples {
				P[y][x] = mix(P[y][x], th.ripple, 0.22)
			}
		}
		wobble := math.Sin(2 * math.Pi * (t + float64(k)*0.17))
		half := max(1, int((r+1)*(1-float64(k)/9)+0.9*wobble))
		shift := int(math.Round(0.8 * math.Sin(2*math.Pi*(t+float64(k)*0.31))))
		if (k+frame)%2 == 0 || shimmer.Float64() < 0.45 {
			for x := int(ox) - half + shift; x <= int(ox)+half+shift; x++ {
				if x >= 0 && x < w {
					P[y][x] = mix(P[y][x], th.orb, th.streakMix)
				}
			}
		}
	}

	// Fade the bottom into the terminal's background.
	out := make([][]*rgb, scenePixels)
	for y := range P {
		out[y] = make([]*rgb, w)
		for x := range P[y] {
			c := P[y][x]
			if y >= scenePixels-4 {
				f := float64(y-(scenePixels-4)+1) / 4
				if f >= 1 {
					continue // fully faded: leave nil
				}
				c = mix(c, th.fadeTo, f*f)
			}
			out[y][x] = &c
		}
	}
	return out
}

// renderScene turns pixels into 8 lines of half-block characters.
func renderScene(s styles, w, frame int) []string {
	th := night(w)
	if !s.p.dark {
		th = day(w)
	}
	P := pixels(w, th, frame)
	if s.r.ColorProfile() != termenv.TrueColor {
		quantize(P)
	}

	key := func(c *rgb) string {
		if c == nil {
			return ""
		}
		return c.String()
	}
	lines := make([]string, sceneRows)
	for row := 0; row < sceneRows; row++ {
		var b strings.Builder
		x := 0
		for x < w {
			top, bot := key(P[2*row][x]), key(P[2*row+1][x])
			n := 1
			for x+n < w && key(P[2*row][x+n]) == top && key(P[2*row+1][x+n]) == bot {
				n++
			}
			b.WriteString(cell(s.r, top, bot, n))
			x += n
		}
		lines[row] = b.String()
	}
	return lines
}

func cell(r *lipgloss.Renderer, top, bot string, n int) string {
	st := r.NewStyle()
	switch {
	case top == "" && bot == "":
		return strings.Repeat(" ", n)
	case top == "":
		return st.Foreground(lipgloss.Color(bot)).Render(strings.Repeat("▄", n))
	case bot == "":
		return st.Foreground(lipgloss.Color(top)).Render(strings.Repeat("▀", n))
	case top == bot:
		return st.Background(lipgloss.Color(top)).Render(strings.Repeat(" ", n))
	default:
		return st.Foreground(lipgloss.Color(top)).Background(lipgloss.Color(bot)).Render(strings.Repeat("▀", n))
	}
}

// Terminals that only report 256 colours would round the dark purples to
// bright navy and magenta. Snap every pixel to a hand-picked set of muted
// purples, greys and warm tones from the 256-colour palette instead.
var safe256 = func() []rgb {
	idx := []int{
		16, 232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 255,
		53, 54, 59, 60, 61, 96, 97, 98, 102, 103, 104, 139, 140, 141, 145, 146, 147, 182, 183, 189,
		174, 175, 176, 180, 181, 216, 217, 218, 222, 223, 224, 225, 230, 231,
	}
	out := make([]rgb, len(idx))
	steps := []float64{0, 95, 135, 175, 215, 255}
	for i, n := range idx {
		switch {
		case n >= 232:
			v := float64(8 + (n-232)*10)
			out[i] = rgb{v, v, v}
		default:
			n -= 16
			out[i] = rgb{steps[n/36], steps[(n/6)%6], steps[n%6]}
		}
	}
	return out
}()

func quantize(P [][]*rgb) {
	for y := range P {
		for x := range P[y] {
			c := P[y][x]
			if c == nil {
				continue
			}
			best, bd := safe256[0], math.MaxFloat64
			for _, s := range safe256 {
				dr, dg, db := c.r-s.r, c.g-s.g, c.b-s.b
				d := 2*dr*dr + 4*dg*dg + 3*db*db
				if d < bd {
					best, bd = s, d
				}
			}
			P[y][x] = &best
		}
	}
}
