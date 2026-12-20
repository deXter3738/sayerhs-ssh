# sayerhs-ssh

The terminal edition of sayerhs.com. Visitors run:

```
ssh term.sayerhs.com
```

and see the Sunset splash: the animated pixel lake with the moon, your name, the rainbow "imagination.", links and live Mumbai time. Built with Go, [Wish](https://github.com/charmbracelet/wish) (SSH server), [Bubble Tea](https://github.com/charmbracelet/bubbletea) (screen) and [Lip Gloss](https://github.com/charmbracelet/lipgloss) (colours).

## Files

| File | What's in it |
|---|---|
| `content.go` | All the words, links and the Résumé URL. Edit copy here. |
| `theme.go` | Text colours for dark and light terminals, with 256- and 16-colour fallbacks. |
| `scene.go` | The pixel-art lake, moon, stars, sun and birds, and the 8-frame animation. |
| `model.go` | Layout: column, construction lines, rules, rows. |
| `main.go` | The SSH server, plus a `-local` preview mode. |
| `deploy/sayerhs-ssh.service` | systemd service for the VM. |

## 1. Run it on your Mac

```
brew install go
cd sayerhs-ssh
go mod tidy          # first time only: downloads the libraries
go run . -local      # preview in this terminal (q to quit)
```

To test the real SSH experience:

```
go run .                      # starts the server on port 23234
ssh -p 23234 localhost        # in another terminal tab
```

The first run creates `.ssh/id_ed25519`. That is the server's identity key, so keep it and never commit it (it's in `.gitignore`).

**Before going live:** put your résumé link in `resumeURL` in `content.go`. Until then, "Résumé" shows but isn't clickable.

## 2. How it adapts to each visitor

- **Dark terminal theme:** the night scene with the moon and the lavender text from the design.
- **Light terminal theme:** the sunset day scene with darker text, so everything stays readable.
- **Colour support:** true-colour terminals (Ghostty, Kitty, WezTerm, iTerm2, macOS Terminal on Tahoe) get exact colours. Terminals that only report 256 colours get a calm grey night instead of mis-rounded purples.
- **Window size:** the scene stretches to any width and the column stays centred. Below 24 rows the scene steps aside; on narrow windows lines wrap.
- **Links:** sayerhs.com and Résumé are clickable in terminals that support hyperlinks (Ghostty, iTerm2, Kitty, WezTerm, Windows Terminal).
- The terminal's own background is never painted.

## 3. Deploy to your free VM

These steps assume Ubuntu on the Oracle AMD micro or Google e2-micro VM. Replace `VM_IP` with your server's IP.

### a. Move your own SSH login to port 2222 first

Visitors will use port 22, so your admin login moves to 2222. **Do this carefully: test the new port before closing your current session.**

1. Open TCP 2222 and TCP 22 in the cloud firewall (Oracle: VCN security list; Google: VPC firewall rule).
2. Oracle Ubuntu images also block ports in iptables:
   ```
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 2222 -j ACCEPT
   sudo netfilter-persistent save
   ```
3. Change the SSH port. On Ubuntu 24.04:
   ```
   sudo mkdir -p /etc/systemd/system/ssh.socket.d
   printf '[Socket]\nListenStream=\nListenStream=2222\n' | sudo tee /etc/systemd/system/ssh.socket.d/port.conf
   sudo systemctl daemon-reload && sudo systemctl restart ssh.socket
   ```
   On older Ubuntu, set `Port 2222` in `/etc/ssh/sshd_config` and run `sudo systemctl restart ssh`.
4. In a **new** terminal tab, check that `ssh -p 2222 ubuntu@VM_IP` works. Only then close the old session.

### b. Install the portfolio service

On the VM:

```
sudo useradd --system --home /opt/sayerhs-ssh --shell /usr/sbin/nologin sayerhs
sudo mkdir -p /opt/sayerhs-ssh && sudo chown sayerhs:sayerhs /opt/sayerhs-ssh
```

From your Mac (in the project folder):

```
scp -P 2222 deploy/sayerhs-ssh.service ubuntu@VM_IP:/tmp/
ssh -p 2222 ubuntu@VM_IP 'sudo mv /tmp/sayerhs-ssh.service /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable sayerhs-ssh'
make deploy VM=ubuntu@VM_IP        # builds, uploads and starts it
```

Use `make deploy VM=ubuntu@VM_IP ARCH=arm64` if your VM is Oracle's Ampere (Arm) shape.

### c. Point the domain at it

In Cloudflare DNS for sayerhs.com, add an **A** record: name `term`, value `VM_IP`, proxy **off** (grey cloud). Cloudflare's proxy doesn't carry SSH.

Then from anywhere:

```
ssh term.sayerhs.com
```

### d. Updating

Edit, then `make deploy VM=ubuntu@VM_IP`. Logs: `ssh -p 2222 ubuntu@VM_IP journalctl -u sayerhs-ssh -f`.

## Notes

- Nobody needs a password or key to connect, and visitors can only see this screen: there's no shell behind it.
- Sessions close after 10 minutes idle or 30 minutes total, to keep the free VM light.
- `q`, `esc` or `ctrl+c` closes the screen.
- This uses Wish v1, which still works. Charm now publishes v2 at `charm.land/wish/v2`; moving to it later is optional.
