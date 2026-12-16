#!/usr/bin/env bash
# One-time server setup for ikiva on Ubuntu 24.04. Run as root:
#   bash bootstrap.sh
# It asks for your own SSH public key and prints two keys ONCE that only you keep:
#   1. the GitHub Actions deploy key (paste into the GitHub secret, then it is deleted here)
#   2. the backup decryption key (store offline; the server keeps only the public half)
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "root olarak çalıştırın"; exit 1; }
. /etc/os-release
[ "$VERSION_ID" = "24.04" ] || echo "Uyarı: Ubuntu 24.04 bekleniyordu, bulunan $VERSION_ID"
REPO=${REPO:-https://github.com/ysemih0/ikiva}
REF=${REF:-cloudflare}
export DEBIAN_FRONTEND=noninteractive

echo "== Paketler"
apt-get update -q
apt-get -yq upgrade
apt-get -yq install ca-certificates curl gnupg ufw fail2ban unattended-upgrades sqlite3 age rsync debian-keyring debian-archive-keyring apt-transport-https
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 24 ]; then
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
  apt-get -yq install nodejs
fi
if ! command -v caddy >/dev/null; then
  curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -q && apt-get -yq install caddy
fi
dpkg-reconfigure -f noninteractive unattended-upgrades
timedatectl set-timezone Europe/Istanbul || true

echo "== Kullanıcılar ve dizinler"
id ikiva >/dev/null 2>&1 || useradd --system --home /var/lib/ikiva --shell /usr/sbin/nologin ikiva
id deploy >/dev/null 2>&1 || useradd --create-home --shell /bin/bash deploy
install -d -m 755 -o deploy -g deploy /srv/ikiva /srv/ikiva/releases
install -d -m 700 -o ikiva -g ikiva /var/lib/ikiva
install -d -m 700 -o root -g root /var/backups/ikiva
install -d -m 750 -o root -g ikiva /etc/ikiva
install -d -m 700 -o deploy -g deploy /home/deploy/incoming /home/deploy/.ssh
[ -f /etc/ikiva/env ] || install -m 640 -o root -g ikiva /dev/null /etc/ikiva/env

echo "== Yardımcı betikler ve servisler"
tmp=$(mktemp -d)
curl -fsSL "$REPO/archive/$REF.tar.gz" | tar -xz -C "$tmp" --strip-components=1
for f in ikiva-deploy ikiva-import ikiva-secret ikiva-backup ikiva-ssh-lock ikiva-trafik; do
  install -m 750 -o root -g root "$tmp/deploy/vds/$f" /usr/local/bin/$f
done
install -m 644 "$tmp/deploy/vds/ikiva.service" /etc/systemd/system/ikiva.service
install -m 644 "$tmp/deploy/vds/ikiva-backup.service" /etc/systemd/system/ikiva-backup.service
install -m 644 "$tmp/deploy/vds/ikiva-backup.timer" /etc/systemd/system/ikiva-backup.timer
install -m 644 "$tmp/deploy/vds/ikiva-trafik.service" /etc/systemd/system/ikiva-trafik.service
install -m 644 "$tmp/deploy/vds/ikiva-trafik.timer" /etc/systemd/system/ikiva-trafik.timer
install -m 644 "$tmp/deploy/vds/Caddyfile" /etc/caddy/Caddyfile
rm -rf "$tmp"
cat > /etc/sudoers.d/ikiva-deploy <<'SUDO'
deploy ALL=(root) NOPASSWD: /usr/local/bin/ikiva-deploy *, /usr/local/bin/ikiva-import *, /usr/local/bin/ikiva-backup, /usr/bin/systemctl reload caddy, /usr/bin/systemctl status ikiva
SUDO
chmod 440 /etc/sudoers.d/ikiva-deploy
visudo -cf /etc/sudoers.d/ikiva-deploy
systemctl daemon-reload
systemctl enable ikiva ikiva-backup.timer ikiva-trafik.timer >/dev/null
systemctl start ikiva-backup.timer ikiva-trafik.timer
systemctl reload caddy || systemctl restart caddy

echo "== Güvenlik duvarı"
ufw default deny incoming >/dev/null
ufw default allow outgoing >/dev/null
ufw allow OpenSSH >/dev/null
ufw allow 80/tcp >/dev/null
ufw allow 443 >/dev/null
ufw --force enable >/dev/null
systemctl enable --now fail2ban >/dev/null

echo "== SSH"
read -rp "Kendi SSH public anahtarınız (ssh-ed25519 ... ile başlayan satır, boş bırakılabilir): " admin_key
if [[ $admin_key =~ ^ssh-(ed25519|rsa)\  ]]; then
  install -d -m 700 /root/.ssh
  touch /root/.ssh/authorized_keys && chmod 600 /root/.ssh/authorized_keys
  grep -qxF "$admin_key" /root/.ssh/authorized_keys || echo "$admin_key" >> /root/.ssh/authorized_keys
  echo "Anahtarınız eklendi. Şifreyle giriş ŞİMDİLİK AÇIK. Anahtarla girişi doğruladıktan sonra:"
  echo "  sudo ikiva-ssh-lock"
else
  echo "Anahtar verilmedi: şifreyle giriş açık kalıyor (fail2ban etkin)."
fi
if [ ! -f /home/deploy/.ssh/authorized_keys ] || [ "${NEW_DEPLOY_KEY:-0}" = 1 ]; then
  k=$(mktemp -d)
  ssh-keygen -q -t ed25519 -N '' -C ikiva-github-actions -f "$k/id"
  echo "restrict $(cat "$k/id.pub")" > /home/deploy/.ssh/authorized_keys
  chown -R deploy:deploy /home/deploy/.ssh && chmod 600 /home/deploy/.ssh/authorized_keys
  echo
  echo "================ GITHUB SECRET: VDS_SSH_KEY (tamamını kopyalayın) ================"
  cat "$k/id"
  echo "=================================================================================="
  shred -u "$k/id" && rm -rf "$k"
fi
echo "Sunucu SSH parmak izi (GitHub secret VDS_HOST_KEY için):"
ssh-keyscan -t ed25519 localhost 2>/dev/null | sed 's/^localhost/212.64.216.178/'

echo "== Yedek şifreleme anahtarı"
if [ ! -f /etc/ikiva/backup.pub ]; then
  k=$(mktemp -d)
  age-keygen -o "$k/key" 2>/dev/null
  age-keygen -y "$k/key" > /etc/ikiva/backup.pub
  chmod 644 /etc/ikiva/backup.pub
  echo
  echo "================ YEDEK ANAHTARI: çevrimdışı saklayın, sunucuda tutulmuyor ================"
  cat "$k/key"
  echo "========================================================================================="
  shred -u "$k/key" && rm -rf "$k"
fi

echo "== Sırlar"
echo "AUTH_PEPPER, CONTROLLER, CONTROLLER_ADDRESS, CONTACT, MODERATOR_HASH: sudo ikiva-secret <AD> ile girin (değer ekrana yazılmaz)."
echo
echo "Kurulum tamamlandı."
