# sayerhs-ssh

The terminal edition of sayerhs.com. Visitors run one line:

```
curl -fsSL https://term.sayerhs.com/run | sh                      # Mac and Linux
powershell -c "irm https://term.sayerhs.com/run.ps1 | iex"        # Windows
```

It downloads the app to a temporary folder, checks it, runs it and deletes it. Nothing is installed. They see the Sunset splash: the animated pixel lake with the moon, your name, the rainbow "imagination.", links and live Mumbai time. Built with Go, [Bubble Tea](https://github.com/charmbracelet/bubbletea) (screen) and [Lip Gloss](https://github.com/charmbracelet/lipgloss) (colours).

## Files

| File | What's in it |
|---|---|
| `content.go` | All the words, links and the Résumé URL. Edit copy here. |
| `theme.go` | Text colours for dark and light terminals, with 256- and 16-colour fallbacks. |
| `scene.go` | The pixel-art lake, moon, stars, sun and birds, and the 8-frame animation. |
| `model.go` | Layout: column, construction lines, rules, rows. |
| `main.go` | Starts the app. `-local` opens it in this terminal, which is what visitors get. Without it, it runs as an SSH server. |
| `web/` | Only the two scripts, `run` and `run.ps1`, and `vercel.json`. Hosted on Vercel at term.sayerhs.com, with `web` as the root directory. Every other address there is redirected to sayerhs.com/terminal. |
| `.github/workflows/release.yml` | Builds the app for every system when a version tag is pushed. |
| `deploy/` | Only for hosting it over SSH on your own server. Not used by term.sayerhs.com. |

## Run it on your Mac

```
brew install go
cd sayerhs-ssh
go mod tidy          # first time only: downloads the libraries
go run . -local      # preview in this terminal (q to quit)
```

## Publish a new version

```
git tag v1.0.1
git push origin v1.0.1
```

GitHub builds it for Mac, Linux and Windows and puts it on Releases. The run commands always use the latest one. To build the files yourself, use `make release`.

## The web page

The page people see in a browser lives on the main site, at [sayerhs.com/terminal](https://sayerhs.com/terminal), in a private repository. term.sayerhs.com only serves `/run` and `/run.ps1`, which the copy-paste commands download, and redirects everything else there. Vercel deploys `web/` when you merge to `main`.

## How it adapts to each visitor

- **Dark terminal theme:** the night scene with the moon and the lavender text from the design.
- **Light terminal theme:** the sunset day scene with darker text, so everything stays readable.
- **Colour support:** true-colour terminals (Ghostty, Kitty, WezTerm, iTerm2, macOS Terminal on Tahoe) get exact colours. Terminals that only report 256 colours get a calm grey night instead of mis-rounded purples.
- **Window size:** the scene stretches to any width and the column stays centred. Below 24 rows the scene steps aside; on narrow windows lines wrap.
- **Links:** sayerhs.com and Résumé are clickable in terminals that support hyperlinks (Ghostty, iTerm2, Kitty, WezTerm, Windows Terminal).
- The terminal's own background is never painted.

## Host it over SSH instead (optional)

The app can still run as an SSH server: `go run .` starts it on port 23234, then `ssh -p 23234 localhost`. It needs a server that is always on. `deploy/` has a systemd service, and `make deploy VM=you@your-server` builds and uploads it. Full setup steps are in this file's history, before v1.0.0.

## Notes

- `q`, `esc` or `ctrl+c` closes the screen.
- Over SSH, nobody needs a password or key, and visitors can only see this screen: there's no shell behind it. Sessions close after 10 minutes idle or 30 minutes in total.
