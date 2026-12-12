#!/usr/bin/env bash
set -euo pipefail

install_dir=$1
phpmyadmin_reader=$(sed -n 's/^FARS_PHPMYADMIN_READER_PASSWORD=//p' "$install_dir/.installer.env")
[[ $phpmyadmin_reader =~ ^[0-9a-f]{64}$ ]] || exit 0

"$install_dir/compose.sh" exec -T database sh -ec '
      client=$(command -v mysql)
      MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec "$client" --protocol=socket -uroot
    ' <<SQL
CREATE USER IF NOT EXISTS 'fars_console_reader'@'%' IDENTIFIED BY '$phpmyadmin_reader';
ALTER USER 'fars_console_reader'@'%' IDENTIFIED BY '$phpmyadmin_reader';
GRANT SELECT ON fars_panel.node_usages TO 'fars_console_reader'@'%';
GRANT SELECT ON fars_panel.node_user_usages TO 'fars_console_reader'@'%';
GRANT SELECT ON fars_panel.node_outbound_usages TO 'fars_console_reader'@'%';
SQL
