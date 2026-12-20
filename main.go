// sayerhs-ssh serves Shreyas Bhosale's portfolio over SSH:
//
//	ssh term.sayerhs.com
//
// Run `go run . -local` to preview it in your own terminal without SSH.
package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"net"
	"os"
	"os/signal"
	"syscall"
	"time"
	_ "time/tzdata" // Mumbai time works even on servers without timezone data

	tea "github.com/charmbracelet/bubbletea"
	"github.com/charmbracelet/lipgloss"
	"github.com/charmbracelet/log"
	"github.com/charmbracelet/ssh"
	"github.com/charmbracelet/wish"
	"github.com/charmbracelet/wish/activeterm"
	bm "github.com/charmbracelet/wish/bubbletea"
	"github.com/charmbracelet/wish/logging"
)

func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func main() {
	local := flag.Bool("local", false, "preview in this terminal instead of starting the SSH server")
	flag.Parse()

	if *local {
		p := tea.NewProgram(newModel(lipgloss.DefaultRenderer()), tea.WithAltScreen())
		if _, err := p.Run(); err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
		return
	}

	host := env("HOST", "0.0.0.0")
	port := env("PORT", "23234") // use 22 in production, see README
	keyPath := env("HOST_KEY_PATH", ".ssh/id_ed25519")

	srv, err := wish.NewServer(
		wish.WithAddress(net.JoinHostPort(host, port)),
		wish.WithHostKeyPath(keyPath), // created automatically on first run
		wish.WithIdleTimeout(10*time.Minute),
		wish.WithMaxTimeout(30*time.Minute),
		wish.WithMiddleware(
			bm.Middleware(teaHandler),
			activeterm.Middleware(), // ask for a real terminal, not a script
			logging.Middleware(),
		),
	)
	if err != nil {
		log.Fatal("could not create server", "error", err)
	}

	done := make(chan os.Signal, 1)
	signal.Notify(done, os.Interrupt, syscall.SIGINT, syscall.SIGTERM)
	log.Info("starting SSH server", "host", host, "port", port)
	go func() {
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, ssh.ErrServerClosed) {
			log.Error("server stopped", "error", err)
			done <- nil
		}
	}()

	<-done
	log.Info("stopping SSH server")
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil && !errors.Is(err, ssh.ErrServerClosed) {
		log.Error("could not stop server cleanly", "error", err)
	}
}

// teaHandler starts one portfolio screen per visitor. No password or key is
// asked for: anyone can connect, and they only ever see this screen.
func teaHandler(s ssh.Session) (tea.Model, []tea.ProgramOption) {
	pty, _, _ := s.Pty()
	m := newModel(bm.MakeRenderer(s))
	m.width, m.height = pty.Window.Width, pty.Window.Height
	return m, []tea.ProgramOption{tea.WithAltScreen()}
}
