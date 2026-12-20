#!/bin/sh
# Provide safety helpers for the TouchTune installer.
#
# Support the BusyBox ash shell and commands included with the target firmware.
# Stage each boot-critical write beside its destination. Validate the candidate,
# rename it atomically, then validate the published file.

MZD_TEST_MODE="${MZD_TEST_MODE:-0}"
MZD_ROOT="${MZD_ROOT:-}"
TOUCHTUNE_DIR="${TOUCHTUNE_DIR:-$MZD_ROOT/data/touchtune}"
MZD_BACKUP_ROOT="${MZD_BACKUP_ROOT:-$TOUCHTUNE_DIR/backups}"
MZD_COMMON_BACKUP_DIR="$MZD_BACKUP_ROOT/common-js"
MZD_COMMON_BACKUP_FILE="$MZD_COMMON_BACKUP_DIR/Common.js"
MZD_COMMON_BACKUP_META="$MZD_COMMON_BACKUP_DIR/metadata"
MZD_COMMON_TARGET="${MZD_COMMON_TARGET:-$MZD_ROOT/jci/gui/common/js/Common.js}"
MZD_JCI_SCRIPTS="${MZD_JCI_SCRIPTS:-$MZD_ROOT/jci/scripts}"
MZD_NVRAM_DIR="${MZD_NVRAM_DIR:-$MZD_ROOT/sys/class/nvram/nv-config}"
MZD_VERSION_INI="${MZD_VERSION_INI:-$MZD_ROOT/jci/version.ini}"
MZD_MOUNTS_FILE="${MZD_MOUNTS_FILE:-$MZD_ROOT/proc/mounts}"
MZD_WATCHDOG_VALUE="${MZD_WATCHDOG_VALUE:-$MZD_ROOT/sys/class/gpio/Watchdog Disable/value}"
MZD_OPENSSL="${MZD_OPENSSL:-/usr/bin/openssl}"
[ -x "$MZD_OPENSSL" ] || MZD_OPENSSL=$(command -v openssl 2>/dev/null || true)
MZD_FSYNC="${MZD_FSYNC:-/bin/fsync}"
[ -x "$MZD_FSYNC" ] || MZD_FSYNC=$(command -v fsync 2>/dev/null || true)

MZD_SUPPORTED_BASE_FW="74.00.324"
MZD_SUPPORTED_FW="74.00.324A"
MZD_PROFILE_ID=""
MZD_PROFILE_STOCK_SHA256=""
MZD_PROFILE_PATCHED_SHA256=""
MZD_PROFILE_STOCK_BYTES=""
# Mode and ownership of the live Common.js, recorded at entry. Mazda ships the
# GUI tree as uid/gid 1000; earlier tools left root-owned copies. Both are
# stock content, so TouchTune preserves whatever it finds instead of asserting.
MZD_COMMON_MODE=""
MZD_COMMON_UID=""
MZD_COMMON_GID=""
MZD_PROFILE_FACTORY_BUS="enable"
MZD_PROFILE_FACTORY_LVDS="enable"

MZD_SM_CONF="${MZD_SM_CONF:-$MZD_ROOT/jci/sm/sm.conf}"
MZD_OEM_AA_DIR="${MZD_OEM_AA_DIR:-$MZD_ROOT/data_persist/oem-aa-mod}"
MZD_OEM_AA_TARGET="$MZD_OEM_AA_DIR/libpatch-blmjciaapa.so"
MZD_OEM_AA_TAG="<environ_var>LD_PRELOAD=/data_persist/oem-aa-mod/libpatch-blmjciaapa.so</environ_var>"
MZD_SM_BACKUP_DIR="$MZD_BACKUP_ROOT/sm-conf"
MZD_SM_BACKUP_FILE="$MZD_SM_BACKUP_DIR/sm.conf"
MZD_SM_BACKUP_META="$MZD_SM_BACKUP_DIR/metadata"
MZD_SM_MODE=""
MZD_SM_UID=""
MZD_SM_GID=""
MZD_OEM_AA_USB_PRESENT=0
MZD_OEM_AA_USB_SO=""
MZD_OEM_AA_USB_SHA=""
MZD_OEM_AA_HAD_SO=0

MZD_ROOT_WRITABLE=0
MZD_WATCHDOG_DISABLED=0
MZD_COMMON_STAGE=
MZD_BACKUP_STAGE=
MZD_SM_STAGE=
MZD_SM_BACKUP_STAGE=
MZD_OEM_AA_STAGE=
MZD_TRANSACTION_ACTIVE=0

# Optional ScreenTune-inspired suite configuration (parsed strictly from $USB/touchtune.conf).
MZD_CONF_PRESENT=0
MZD_CONF_TOUCH_WHILE_MOVING=1
MZD_CONF_OEM_AA_MOD=1
MZD_CONF_FAST_BOOT=0
MZD_CONF_EARLY_CARPLAY=0
MZD_CONF_RELIABILITY_PATCHES=0
MZD_CONF_DISABLE_CD=0
MZD_CONF_DISABLE_DVD=0
MZD_CONF_DISABLE_TV=0
MZD_CONF_DISABLE_SIRIUSXM=0
MZD_CONF_DISABLE_STITCHER=0
MZD_CONF_DISABLE_AHA=0
MZD_CONF_DISABLE_PANDORA=0
MZD_CONF_DISABLE_TRAFFIC=0
MZD_CONF_DISABLE_WEATHER=0
MZD_CONF_DISABLE_UI_TRANSITIONS=0
MZD_CONF_DISABLE_VERBOSE_LOGS=0
MZD_CONF_SKIP_DISCLAIMER=0
MZD_CONF_SKIP_BOOT_ANIM=0
MZD_CONF_REMOVE_CAMERA_WARNING=0
MZD_CONF_DISABLE_MENU_BEEPS=0
MZD_CONF_FAST_LIST_LOOP=0
MZD_CONF_GHOST_TOUCH_LOCK=0

# Suite target paths (overridable in disposable host tests).
MZD_SM_WCP_CONF="${MZD_SM_WCP_CONF:-$MZD_ROOT/jci/sm/sm_WCP.conf}"
MZD_SYSAPP_TARGET="${MZD_SYSAPP_TARGET:-$MZD_ROOT/jci/gui/apps/system/js/systemApp.js}"
MZD_LIST2_TARGET="${MZD_LIST2_TARGET:-$MZD_ROOT/jci/gui/common/controls/List2/js/List2Ctrl.js}"
MZD_CAM_DICT_TARGET="${MZD_CAM_DICT_TARGET:-$MZD_ROOT/jci/gui/apps/backupparking/js/backupparkingAppDict_en_US.js}"
MZD_BEEP_SCRIPT_TARGET="${MZD_BEEP_SCRIPT_TARGET:-$MZD_ROOT/jci/scripts/play_beep.sh}"
MZD_BUTTON_CTRL_TARGET="${MZD_BUTTON_CTRL_TARGET:-$MZD_ROOT/jci/gui/common/controls/Button/js/ButtonCtrl.js}"
MZD_TOUCH_CTRL_TARGET="${MZD_TOUCH_CTRL_TARGET:-$MZD_ROOT/jci/gui/common/controls/Touch/js/TouchCtrl.js}"
MZD_GUI_CSS_TARGET="${MZD_GUI_CSS_TARGET:-$MZD_ROOT/jci/gui/common/css/common.css}"
MZD_GUI_FRAMEWORK_CSS_TARGET="${MZD_GUI_FRAMEWORK_CSS_TARGET:-$MZD_ROOT/jci/gui/framework/css/framework.css}"
MZD_GUI_FRAMEWORK_JS_TARGET="${MZD_GUI_FRAMEWORK_JS_TARGET:-$MZD_ROOT/jci/gui/framework/js/framework.js}"
MZD_JCI_LOG_SCRIPT_TARGET="${MZD_JCI_LOG_SCRIPT_TARGET:-$MZD_ROOT/jci/scripts/start_logger.sh}"
MZD_METERS_DIR="${MZD_METERS_DIR:-$MZD_ROOT/data_persist/touchtune-meters}"
MZD_METERS_TARGET="$MZD_METERS_DIR/meters-app"
MZD_RESOURCES_DIR="${MZD_RESOURCES_DIR:-$MZD_ROOT/jci/resources}"
MZD_NATIVEGUI_IMAGES_DIR="${MZD_NATIVEGUI_IMAGES_DIR:-$MZD_ROOT/jci/nativegui/images}"

# Suite staging and backup tracking for cleanup/rollback.
MZD_SM_WCP_STAGE=
MZD_SYSAPP_STAGE=
MZD_LIST2_STAGE=
MZD_CAM_DICT_STAGE=
MZD_CAM_PNG_STAGE=
MZD_BEEP_STAGE=
MZD_TOUCH_STAGE=
MZD_GUI_CSS_STAGE=
MZD_FRAMEWORK_LOG_STAGE=
MZD_LOG_SCRIPT_STAGE=
MZD_METERS_STAGE=
MZD_BOOT_ANIM_STAGE=
MZD_SUITE_BACKUP_STAGE=
MZD_METERS_USB_PRESENT=0
MZD_METERS_USB_BIN=""
MZD_METERS_USB_SHA=""
MZD_METERS_HAD_BIN=0
MZD_BOOT_ANIM_USB_FILES=""
MZD_BOOT_ANIM_MODIFIED_FILES=""
MZD_CAM_PNG_MODIFIED_FILES=""
MZD_SUITE_APPLIED=""
MZD_SUITE_SKIPPED=""
MZD_SM_WCP_MODIFIED=0
MZD_SYSAPP_MODIFIED=0
MZD_LIST2_MODIFIED=0
MZD_CAM_DICT_MODIFIED=0
MZD_BEEP_MODIFIED=0
MZD_BEEP_TARGET_USED=""
MZD_TOUCH_MODIFIED=0
MZD_GUI_CSS_MODIFIED=0
MZD_GUI_CSS_TARGET_USED=""
MZD_FRAMEWORK_LOG_MODIFIED=0
MZD_LOG_SCRIPT_MODIFIED=0
MZD_METERS_MODIFIED=0

mzd_log() { printf '%s\n' "[touchtune] $1" >&2; }

mzd_popup() {
    [ "$MZD_TEST_MODE" = "1" ] && return 0
    [ -x "$MZD_ROOT/jci/tools/jci-dialog" ] || return 0
    killall -q jci-dialog 2>/dev/null || true
    "$MZD_ROOT/jci/tools/jci-dialog" --info --title="TouchTune" --text="$1" \
        --no-cancel >/dev/null 2>&1 &
}

mzd_current_firmware() {
    [ -r "$MZD_VERSION_INI" ] || return 1
    local ver patch
    ver=$(grep '^JCI_SW_VER=' "$MZD_VERSION_INI" | cut -d'"' -f2 | tr -d '\r' | tr '[:lower:]' '[:upper:]') || return 1
    ver=${ver##*_}
    patch=$(grep '^JCI_SW_VER_PATCH=' "$MZD_VERSION_INI" | cut -d'"' -f2 | tr -d '\r' | tr '[:lower:]' '[:upper:]') || true
    if [ -n "$ver" ] && [ -n "$patch" ]; then
        case "$ver" in
            *"$patch") ;;
            *) ver="${ver}${patch}" ;;
        esac
    fi
    [ -n "$ver" ] || return 1
    printf '%s\n' "$ver"
}

# Select a content profile after validating the firmware. Tests may inject a
# fixture profile. Production accepts only the profiles listed below.
mzd_select_profile() {
    local fw="$1"
    case "$fw" in
        "$MZD_SUPPORTED_BASE_FW"|"$MZD_SUPPORTED_FW")
            MZD_PROFILE_ID="mazda-connect-74.00.324-common-v1"
            MZD_PROFILE_STOCK_SHA256="376b30a46366a543122956d7feb1b44f147425015837a4d83fedf12a67943351"
            MZD_PROFILE_PATCHED_SHA256="019eba18e8d629ddb1d55563aab138ce1eb3329fab67b71d9b4178377cf9d9ce"
            MZD_PROFILE_STOCK_BYTES="98348"
            ;;
        *) return 1 ;;
    esac

    if [ "$MZD_TEST_MODE" = "1" ] && [ -n "${TOUCHTUNE_TEST_STOCK_SHA256:-}" ]; then
        MZD_PROFILE_ID="test-common-v1"
        MZD_PROFILE_STOCK_SHA256="$TOUCHTUNE_TEST_STOCK_SHA256"
        MZD_PROFILE_PATCHED_SHA256="${TOUCHTUNE_TEST_PATCHED_SHA256:?}"
        MZD_PROFILE_STOCK_BYTES="${TOUCHTUNE_TEST_STOCK_BYTES:?}"
    fi
    return 0
}

mzd_require_firmware() {
    local fw
    if ! fw=$(mzd_current_firmware); then
        mzd_log "ERROR: cannot read firmware version from $MZD_VERSION_INI; refusing to run"
        mzd_popup "Could not read the firmware version.\n\nTouchTune supports $MZD_SUPPORTED_FW only.\nNothing was changed.\n\nKeep the USB for touchtune.log."
        return 1
    fi
    if ! mzd_select_profile "$fw"; then
        mzd_log "ERROR: firmware $fw is unsupported; TouchTune targets $MZD_SUPPORTED_FW only"
        mzd_popup "Unsupported firmware: $fw.\n\nTouchTune supports $MZD_SUPPORTED_FW only.\nNothing was changed.\n\nKeep the USB for touchtune.log."
        return 1
    fi
    mzd_log "firmware $fw; selected profile $MZD_PROFILE_ID"
}

mzd_sha256() {
    [ -n "$MZD_OPENSSL" ] && [ -x "$MZD_OPENSSL" ] || return 1
    local output digest length
    output=$("$MZD_OPENSSL" dgst -sha256 "$1" 2>/dev/null) || return 1
    digest=${output##* }
    length=${#digest}
    [ "$length" -eq 64 ] || return 1
    case "$digest" in *[!0-9a-fA-F]*) return 1 ;; esac
    printf '%s\n' "$digest" | tr 'A-F' 'a-f'
}

mzd_bytes() {
    local raw count
    raw=$(wc -c < "$1") || return 1
    count=$(printf '%s' "$raw" | tr -d '[:space:]') || return 1
    case "$count" in ''|*[!0-9]*) return 1 ;; esac
    printf '%s\n' "$count"
}

mzd_mode() { stat -c '%a' "$1" 2>/dev/null || stat -f '%Lp' "$1" 2>/dev/null; }
mzd_uid() { stat -c '%u' "$1" 2>/dev/null || stat -f '%u' "$1" 2>/dev/null; }
mzd_gid() { stat -c '%g' "$1" 2>/dev/null || stat -f '%g' "$1" 2>/dev/null; }
mzd_describe_attrs() { printf 'mode=%s uid=%s gid=%s\n' "$(mzd_mode "$1")" "$(mzd_uid "$1")" "$(mzd_gid "$1")"; }
mzd_describe_common() { printf 'sha256=%s bytes=%s %s\n' "$(mzd_sha256 "$1")" "$(mzd_bytes "$1")" "$(mzd_describe_attrs "$1")"; }

# Record the live file's mode and ownership so every replacement reproduces them.
mzd_record_common_attrs() {
    local path="$1" mode uid gid
    mode=$(mzd_mode "$path") && uid=$(mzd_uid "$path") && gid=$(mzd_gid "$path") || return 1
    case "$mode" in [0-7][0-7][0-7]|[0-7][0-7][0-7][0-7]) ;; *) return 1 ;; esac
    case "$uid" in ''|*[!0-9]*) return 1 ;; esac
    case "$gid" in ''|*[!0-9]*) return 1 ;; esac
    MZD_COMMON_MODE=$mode
    MZD_COMMON_UID=$uid
    MZD_COMMON_GID=$gid
}

mzd_fsync_file() {
    if [ -n "$MZD_FSYNC" ] && [ -x "$MZD_FSYNC" ]; then
        "$MZD_FSYNC" "$1"
    elif [ "$MZD_TEST_MODE" = "1" ]; then
        return 0
    else
        mzd_log "ERROR: fsync is unavailable"
        return 1
    fi
}

mzd_fsync_dir() { mzd_fsync_file "$1"; }

mzd_require_regular_file() { [ -f "$1" ] && [ ! -L "$1" ] && [ -r "$1" ]; }
mzd_require_real_dir() { [ -d "$1" ] && [ ! -L "$1" ]; }

mzd_make_real_dir() {
    if [ -e "$1" ] || [ -L "$1" ]; then
        mzd_require_real_dir "$1" || {
            mzd_log "ERROR: managed path is not a real directory: $1"
            return 1
        }
        return 0
    fi
    mkdir "$1" || return 1
    mzd_fsync_dir "$(dirname "$1")"
}

mzd_ensure_data_dir() {
    [ "$MZD_TEST_MODE" = "1" ] && return 0
    mkdir -p /tmp/mnt/data || return 1
    if [ ! -e /data ] && [ ! -L /data ]; then
        ln -s /tmp/mnt/data /data || return 1
    fi
}

mzd_init_state() {
    mzd_ensure_data_dir || return 1
    local data_root
    data_root=$(dirname "$TOUCHTUNE_DIR")
    [ -d "$data_root" ] || { mzd_log "ERROR: data root is unavailable: $data_root"; return 1; }
    mzd_make_real_dir "$TOUCHTUNE_DIR" || return 1
    mzd_make_real_dir "$MZD_BACKUP_ROOT" || return 1
}

mzd_common_state() {
    local path="$1" digest
    mzd_require_regular_file "$path" || return 1
    digest=$(mzd_sha256 "$path") || return 1
    case "$digest" in
        "$MZD_PROFILE_STOCK_SHA256") printf '%s\n' stock ;;
        "$MZD_PROFILE_PATCHED_SHA256") printf '%s\n' patched ;;
        *)
            mzd_log "ERROR: Common.js is neither the stock nor the TouchTune file for $MZD_SUPPORTED_BASE_FW (sha256=$digest); TouchTune only replaces files it recognizes"
            return 1
            ;;
    esac
}

mzd_validate_common() { [ "$(mzd_common_state "$1")" = "$2" ]; }

# Exact content plus the mode and ownership recorded from the live file.
mzd_validate_target_common() {
    local path="$1" wanted="$2"
    [ -n "$MZD_COMMON_MODE" ] && [ -n "$MZD_COMMON_UID" ] && [ -n "$MZD_COMMON_GID" ] || return 1
    mzd_validate_common "$path" "$wanted" || return 1
    [ "$(mzd_mode "$path")" = "$MZD_COMMON_MODE" ] || return 1
    [ "$(mzd_uid "$path")" = "$MZD_COMMON_UID" ] || return 1
    [ "$(mzd_gid "$path")" = "$MZD_COMMON_GID" ] || return 1
}

mzd_transform_common() {
    local source="$1" destination="$2" direction="$3"
    case "$direction" in
        install)
            awk '
                $0 == "        \"Global.AtSpeed\" : this._AtSpeedMsgHandler.bind(this)," {
                    print "        // MZD_TOUCH_WHILE_DRIVING \"Global.AtSpeed\" : this._AtSpeedMsgHandler.bind(this),"
                    next
                }
                { print }
            ' "$source" > "$destination"
            ;;
        uninstall)
            awk '
                $0 == "        // MZD_TOUCH_WHILE_DRIVING \"Global.AtSpeed\" : this._AtSpeedMsgHandler.bind(this)," {
                    print "        \"Global.AtSpeed\" : this._AtSpeedMsgHandler.bind(this),"
                    next
                }
                { print }
            ' "$source" > "$destination"
            ;;
        *) return 1 ;;
    esac
}

mzd_meta_value() {
    local key="$1" file="$2" count value
    count=$(grep -c "^${key}=" "$file" 2>/dev/null || true)
    [ "$count" = 1 ] || return 1
    value=$(grep "^${key}=" "$file") || return 1
    printf '%s\n' "${value#*=}"
}

# Accept the same complete backup-v3 bundle in staging and after publication.
# Keep this schema readable by earlier 1.2 builds; the digest identifies content.
mzd_validate_backup() {
    local dir="${1:-$MZD_COMMON_BACKUP_DIR}" meta format profile path digest bytes baseline bus lvds meta_digest meta_name meta_extra
    meta="$dir/metadata"
    mzd_require_real_dir "$dir" || return 1
    mzd_require_regular_file "$dir/Common.js" || return 1
    mzd_require_regular_file "$meta" || return 1
    mzd_require_regular_file "$dir/metadata.sha256" || return 1
    read -r meta_digest meta_name meta_extra < "$dir/metadata.sha256" || return 1
    [ "$meta_name" = metadata ] && [ -z "$meta_extra" ] || return 1
    [ "$(mzd_sha256 "$meta")" = "$meta_digest" ] || return 1
    format=$(mzd_meta_value format "$meta") || return 1
    profile=$(mzd_meta_value profile "$meta") || return 1
    path=$(mzd_meta_value path "$meta") || return 1
    digest=$(mzd_meta_value sha256 "$meta") || return 1
    bytes=$(mzd_meta_value bytes "$meta") || return 1
    baseline=$(mzd_meta_value nvram_baseline "$meta") || return 1
    bus=$(mzd_meta_value nvram_bus_bcm_speed_restriction "$meta") || return 1
    lvds=$(mzd_meta_value nvram_lvds_speed_restriction "$meta") || return 1
    [ "$format" = touchtune-backup-v3 ] && [ "$profile" = "$MZD_PROFILE_ID" ] || return 1
    [ "$path" = /jci/gui/common/js/Common.js ] || return 1
    [ "$digest" = "$MZD_PROFILE_STOCK_SHA256" ] && [ "$bytes" = "$MZD_PROFILE_STOCK_BYTES" ] || return 1
    case "$bus:$lvds" in enable:enable|enable:disable|disable:enable|disable:disable) ;; *) return 1 ;; esac
    case "$baseline" in
        entry) ;;
        factory-fallback)
            [ "$bus" = "$MZD_PROFILE_FACTORY_BUS" ] && [ "$lvds" = "$MZD_PROFILE_FACTORY_LVDS" ] || return 1
            ;;
        *) return 1 ;;
    esac
    [ "$(mzd_mode "$dir")" = 755 ] || return 1
    [ "$(mzd_mode "$dir/Common.js")" = 444 ] || return 1
    [ "$(mzd_mode "$meta")" = 444 ] || return 1
    [ "$(mzd_mode "$dir/metadata.sha256")" = 444 ] || return 1
    mzd_validate_common "$dir/Common.js" stock
}

mzd_fault() {
    [ "$MZD_TEST_MODE" = "1" ] || return 0
    [ "${TOUCHTUNE_FAULT:-}" = "$1" ] || return 0
    case "$1" in
        truncate-common-candidate) printf '%s\n' 'truncated candidate' > "$2" ;;
        corrupt-common-after-rename)
            printf '%s\n' 'corrupt readback' > "$2"
            TOUCHTUNE_FAULT=
            ;;
        interrupt-before-backup-rename|interrupt-before-common-rename|interrupt-after-common-rename)
            mzd_log "TEST: simulated interruption at $1"
            TOUCHTUNE_FAULT=
            exit 97
            ;;
        backup-write-failure|common-write-failure|common-fsync-failure) return 1 ;;
    esac
}

mzd_remove_stage_file() {
    local path="$1"
    [ -e "$path" ] || [ -L "$path" ] || return 0
    [ -f "$path" ] && [ ! -L "$path" ] || {
        mzd_log "ERROR: staging path is not a regular file: $path"
        return 1
    }
    chmod u+w "$path" 2>/dev/null || true
    rm -f "$path" || return 1
    [ ! -e "$path" ] && [ ! -L "$path" ]
}

mzd_discard_backup_stage() {
    local pending="$1"
    [ -e "$pending" ] || [ -L "$pending" ] || return 0
    mzd_require_real_dir "$pending" || {
        mzd_log "ERROR: backup staging path is not a real directory: $pending"
        return 1
    }
    chmod 0755 "$pending" 2>/dev/null || return 1
    mzd_remove_stage_file "$pending/Common.js" || return 1
    mzd_remove_stage_file "$pending/metadata" || return 1
    mzd_remove_stage_file "$pending/metadata.sha256" || return 1
    rmdir "$pending" || {
        mzd_log "ERROR: backup staging directory contains unexpected files: $pending"
        return 1
    }
}

mzd_populate_backup_stage() {
    local live_state="$1" bus="$2" lvds="$3" pending="$4" raw baseline meta_digest
    raw="$pending/Common.js"
    mzd_fault backup-write-failure "$pending" || return 1
    case "$live_state" in
        stock)
            baseline=entry
            cp -p "$MZD_COMMON_TARGET" "$raw" || return 1
            ;;
        patched)
            baseline=factory-fallback
            bus="$MZD_PROFILE_FACTORY_BUS"
            lvds="$MZD_PROFILE_FACTORY_LVDS"
            mzd_transform_common "$MZD_COMMON_TARGET" "$raw" uninstall || return 1
            ;;
        *) return 1 ;;
    esac
    mzd_validate_common "$raw" stock || {
        mzd_log "ERROR: reconstructed factory Common.js did not match the selected profile"
        return 1
    }
    cat > "$pending/metadata" <<EOF || return 1
format=touchtune-backup-v3
profile=$MZD_PROFILE_ID
path=/jci/gui/common/js/Common.js
sha256=$MZD_PROFILE_STOCK_SHA256
bytes=$MZD_PROFILE_STOCK_BYTES
nvram_baseline=$baseline
nvram_bus_bcm_speed_restriction=$bus
nvram_lvds_speed_restriction=$lvds
EOF
    meta_digest=$(mzd_sha256 "$pending/metadata") || return 1
    printf '%s  metadata\n' "$meta_digest" > "$pending/metadata.sha256" || return 1
    chmod 0444 "$raw" "$pending/metadata" "$pending/metadata.sha256" || return 1
    mzd_fsync_file "$raw" || return 1
    mzd_fsync_file "$pending/metadata" || return 1
    mzd_fsync_file "$pending/metadata.sha256" || return 1
    chmod 0755 "$pending" || return 1
    mzd_fsync_dir "$pending"
}

mzd_create_backup() {
    local live_state="$1" bus="$2" lvds="$3" parent pending
    parent="$MZD_BACKUP_ROOT"
    pending="$parent/.common-js.pending"
    mzd_discard_backup_stage "$pending" || return 1
    MZD_BACKUP_STAGE="$pending"
    mkdir "$pending" || return 1
    if ! mzd_populate_backup_stage "$live_state" "$bus" "$lvds" "$pending" || \
        ! mzd_validate_backup "$pending"; then
        mzd_log "ERROR: could not build the private backup"
        mzd_discard_backup_stage "$pending" || true
        return 1
    fi
    mzd_fault interrupt-before-backup-rename "$pending"
    [ ! -e "$MZD_COMMON_BACKUP_DIR" ] && [ ! -L "$MZD_COMMON_BACKUP_DIR" ] || {
        mzd_log "ERROR: backup appeared while it was being created; refusing to replace it"
        mzd_discard_backup_stage "$pending" || true
        return 1
    }
    if ! mv "$pending" "$MZD_COMMON_BACKUP_DIR"; then
        mzd_discard_backup_stage "$pending" || true
        return 1
    fi
    MZD_BACKUP_STAGE=
    mzd_fsync_dir "$MZD_COMMON_BACKUP_DIR" || return 1
    mzd_fsync_dir "$parent" || return 1
    mzd_validate_backup || {
        mzd_log "ERROR: published backup failed readback validation"
        return 1
    }
    mzd_log "created write-once TouchTune backup for profile $MZD_PROFILE_ID"
}

mzd_ensure_backup() {
    local live_state="$1" bus="$2" lvds="$3"
    if [ -e "$MZD_COMMON_BACKUP_DIR" ] || [ -L "$MZD_COMMON_BACKUP_DIR" ]; then
        if ! mzd_validate_backup; then
            mzd_log "ERROR: TouchTune backup is incomplete, corrupt, or belongs to another profile; refusing to continue"
            return 1
        fi
        mzd_log "validated existing write-once TouchTune backup"
        return 0
    fi
    mzd_create_backup "$live_state" "$bus" "$lvds"
}

mzd_backup_attr() { mzd_meta_value "$1" "$MZD_COMMON_BACKUP_META"; }

# Build the complete replacement from the verified factory backup. Stage it in
# the target directory so the final rename stays on the same filesystem.
mzd_stage_common() {
    local wanted="$1" parent candidate
    mzd_validate_backup || { mzd_log "ERROR: refusing replacement without a valid backup"; return 1; }
    parent=$(dirname "$MZD_COMMON_TARGET")
    candidate="$parent/.Common.js.touchtune.new"
    mzd_remove_stage_file "$candidate" || return 1
    # Discard the second temporary file used by earlier 1.2 installers.
    mzd_remove_stage_file "$parent/.Common.js.touchtune.work" || return 1
    MZD_COMMON_STAGE="$candidate"
    mzd_fault common-write-failure "$candidate" || return 1
    case "$wanted" in
        stock) cp "$MZD_COMMON_BACKUP_FILE" "$candidate" || return 1 ;;
        patched) mzd_transform_common "$MZD_COMMON_BACKUP_FILE" "$candidate" install || return 1 ;;
        *) return 1 ;;
    esac
    chmod "$MZD_COMMON_MODE" "$candidate" || return 1
    chown "$MZD_COMMON_UID:$MZD_COMMON_GID" "$candidate" || return 1
    mzd_fault truncate-common-candidate "$candidate"
    if ! mzd_validate_target_common "$candidate" "$wanted"; then
        mzd_log "ERROR: staged Common.js failed validation; wanted exact $wanted content with mode=$MZD_COMMON_MODE uid=$MZD_COMMON_UID gid=$MZD_COMMON_GID, got $(mzd_describe_common "$candidate")"
        return 1
    fi
    mzd_fault common-fsync-failure "$candidate" || return 1
    mzd_fsync_file "$candidate" || return 1
    sync
}

mzd_publish_common() {
    local wanted="$1" parent
    [ -n "$MZD_COMMON_STAGE" ] || return 1
    parent=$(dirname "$MZD_COMMON_TARGET")
    mzd_fault interrupt-before-common-rename "$MZD_COMMON_STAGE"
    mv -f "$MZD_COMMON_STAGE" "$MZD_COMMON_TARGET" || return 1
    MZD_COMMON_STAGE=
    mzd_fsync_dir "$parent" || return 1
    mzd_fault interrupt-after-common-rename "$MZD_COMMON_TARGET"
    mzd_fault corrupt-common-after-rename "$MZD_COMMON_TARGET"
    if ! mzd_validate_target_common "$MZD_COMMON_TARGET" "$wanted"; then
        mzd_log "ERROR: published Common.js failed readback validation; wanted exact $wanted content with mode=$MZD_COMMON_MODE uid=$MZD_COMMON_UID gid=$MZD_COMMON_GID, got $(mzd_describe_common "$MZD_COMMON_TARGET")"
        return 1
    fi
    mzd_log "published and read back exact $wanted Common.js"
}

mzd_read_nvram() {
    local key="$1" value
    [ -f "$MZD_NVRAM_DIR/keys/$key" ] && [ ! -L "$MZD_NVRAM_DIR/keys/$key" ] && \
        [ -r "$MZD_NVRAM_DIR/keys/$key" ] || return 1
    value=$(tr -d '\r\n' < "$MZD_NVRAM_DIR/keys/$key") || return 1
    case "$value" in enable|disable) printf '%s\n' "$value" ;; *) return 1 ;; esac
}

# True when Mazda has not created this key yet. The stock setters create missing
# keys, so a missing key is the factory state, not an unreadable one.
mzd_nvram_key_absent() {
    local key="$1"
    mzd_require_real_dir "$MZD_NVRAM_DIR/keys" || return 1
    [ ! -e "$MZD_NVRAM_DIR/keys/$key" ] && [ ! -L "$MZD_NVRAM_DIR/keys/$key" ]
}

mzd_nvram_factory_value() {
    case "$1" in
        bus_bcm_speed_restriction) printf '%s\n' "$MZD_PROFILE_FACTORY_BUS" ;;
        lvds_speed_restriction) printf '%s\n' "$MZD_PROFILE_FACTORY_LVDS" ;;
        *) return 1 ;;
    esac
}

# Current value, or the factory value while the key has not been created yet.
mzd_read_nvram_or_factory() {
    local key="$1" value
    if value=$(mzd_read_nvram "$key"); then
        printf '%s\n' "$value"
        return 0
    fi
    mzd_nvram_key_absent "$key" || return 1
    mzd_nvram_factory_value "$key"
}

mzd_nvram_setter() {
    case "$1" in
        bus_bcm_speed_restriction) printf '%s\n' "$MZD_JCI_SCRIPTS/set_speed_restriction_config.sh" ;;
        lvds_speed_restriction) printf '%s\n' "$MZD_JCI_SCRIPTS/set_lvds_speed_restriction_config.sh" ;;
        *) return 1 ;;
    esac
}

mzd_require_nvram_setters() {
    local setter
    for setter in \
        "$MZD_JCI_SCRIPTS/set_speed_restriction_config.sh" \
        "$MZD_JCI_SCRIPTS/set_lvds_speed_restriction_config.sh"
    do
        [ -f "$setter" ] && [ ! -L "$setter" ] && [ -x "$setter" ] || {
            mzd_log "ERROR: required NVRAM setter is unavailable: $setter"
            return 1
        }
    done
}

mzd_set_nvram() {
    local key="$1" wanted="$2" setter actual
    case "$wanted" in enable|disable) ;; *) return 1 ;; esac
    # Live keys reflect memory even when a prior commit failed. Always run the
    # stock setter so matching values still require a successful commit.
    setter=$(mzd_nvram_setter "$key") || return 1
    [ -x "$setter" ] || { mzd_log "ERROR: required NVRAM setter is missing: $setter"; return 1; }
    if ! "$setter" "$wanted"; then
        mzd_log "ERROR: NVRAM setter failed for $key=$wanted"
        return 1
    fi
    actual=$(mzd_read_nvram "$key") || {
        mzd_log "ERROR: could not read back NVRAM key $key"
        return 1
    }
    if [ "$actual" != "$wanted" ]; then
        mzd_log "ERROR: NVRAM readback mismatch for $key (wanted $wanted, got $actual)"
        return 1
    fi
    mzd_log "verified NVRAM $key=$wanted"
}

mzd_set_touch_nvram() {
    local bus="$1" lvds="$2"
    mzd_set_nvram bus_bcm_speed_restriction "$bus" || return 1
    mzd_set_nvram lvds_speed_restriction "$lvds" || return 1
}


mzd_touchtune_installed() {
    [ -n "$MZD_PROFILE_PATCHED_SHA256" ] || return 1
    mzd_validate_common "$MZD_COMMON_TARGET" patched 2>/dev/null
}

mzd_choose_action() {
    local installed="${1:-0}" code
    if [ "$MZD_TEST_MODE" = "1" ]; then
        case "${TOUCHTUNE_TEST_ACTION:-install}" in
            install|uninstall|cancel) printf '%s\n' "${TOUCHTUNE_TEST_ACTION:-install}" ;;
            *) return 1 ;;
        esac
        return 0
    fi
    [ -x "$MZD_ROOT/jci/tools/jci-dialog" ] || return 1
    killall -q jci-dialog 2>/dev/null || true
    if [ "$installed" = "1" ]; then
        "$MZD_ROOT/jci/tools/jci-dialog" --3-button-dialog --title="TOUCHTUNE" \
            --text="TouchTune is installed.\nChoose an action." --ok-label="REPAIR" \
            --cancel-label="REMOVE" --button3-label="CANCEL" >/dev/null 2>&1
        code=$?
        case "$code" in 0) echo install ;; 1) echo uninstall ;; 2) echo cancel ;; *) return 1 ;; esac
    else
        "$MZD_ROOT/jci/tools/jci-dialog" --confirm --title="TOUCHTUNE" \
            --text="Install TouchTune?" --ok-label="INSTALL" --cancel-label="CANCEL" \
            >/dev/null 2>&1
        code=$?
        case "$code" in 0) echo install ;; 1) echo cancel ;; *) return 1 ;; esac
    fi
}

mzd_read_launcher_name() {
    local file="$1/LAUNCHER.NAME" name lines raw_lines bytes
    mzd_require_regular_file "$file" || return 1
    name=$(tr -d '\r\n' < "$file") || return 1
    raw_lines=$(wc -l < "$file") || return 1
    lines=$(printf '%s' "$raw_lines" | tr -d '[:space:]') || return 1
    bytes=$(mzd_bytes "$file") || return 1
    [ "$lines" = 1 ] && [ "$bytes" -le 256 ] || return 1
    case "$name" in ''|*/*) return 1 ;; esac
    case "$name" in '$('*').up') ;; *) return 1 ;; esac
    printf '%s\n' "$name"
}

mzd_verify_payload() {
    local root="$1" manifest="$1/PAYLOAD.SHA256" line_count=0 digest rel extra actual actual_path patch_count launcher_count launcher_name seen=' '
    mzd_require_regular_file "$manifest" || { mzd_log "ERROR: PAYLOAD.SHA256 is missing"; return 1; }
    mzd_require_real_dir "$root/lib" && mzd_require_real_dir "$root/patches" || return 1
    launcher_name=$(mzd_read_launcher_name "$root") || { mzd_log "ERROR: LAUNCHER.NAME is invalid"; return 1; }
    while read -r digest rel extra; do
        [ -n "$digest" ] || continue
        [ -z "$extra" ] || { mzd_log "ERROR: malformed payload manifest"; return 1; }
        case "$rel" in
            TOUCHTUNE.ID|VERSION|LAUNCHER.NAME|install-patches.sh|jci-autoupdate|lib/touchtune-helpers.sh|patches/touch-while-driving.sh)
                actual_path="$root/$rel"
                ;;
            @launcher)
                actual_path="$root/$launcher_name"
                ;;
            *) mzd_log "ERROR: unexpected manifest entry: $rel"; return 1 ;;
        esac
        case "$seen" in
            *" $rel "*) mzd_log "ERROR: duplicate manifest entry: $rel"; return 1 ;;
        esac
        seen="$seen$rel "
        mzd_require_regular_file "$actual_path" || { mzd_log "ERROR: payload file missing: $rel"; return 1; }
        actual=$(mzd_sha256 "$actual_path") || { mzd_log "ERROR: cannot hash payload file: $rel"; return 1; }
        [ "$actual" = "$digest" ] || { mzd_log "ERROR: payload digest mismatch: $rel"; return 1; }
        line_count=$((line_count + 1))
    done < "$manifest"
    [ "$line_count" -eq 8 ] || { mzd_log "ERROR: payload manifest must contain exactly eight entries"; return 1; }
    patch_count=0
    for rel in "$root"/patches/*.sh; do
        [ -f "$rel" ] || continue
        patch_count=$((patch_count + 1))
        [ "${rel##*/}" = "touch-while-driving.sh" ] || {
            mzd_log "ERROR: unmanifested patch present: ${rel##*/}"
            return 1
        }
    done
    [ "$patch_count" -eq 1 ] || { mzd_log "ERROR: expected exactly one TouchTune patch"; return 1; }
    launcher_count=0
    for rel in "$root"/* "$root"/.[!.]* "$root"/..?*; do
        case "$rel" in *.[uU][pP]) ;; *) continue ;; esac
        [ -e "$rel" ] || [ -L "$rel" ] || continue
        launcher_count=$((launcher_count + 1))
        [ "${rel##*/}" = "$launcher_name" ] || {
            mzd_log "ERROR: undeclared launcher present: ${rel##*/}"
            return 1
        }
    done
    [ "$launcher_count" -eq 1 ] || { mzd_log "ERROR: expected exactly one TouchTune launcher"; return 1; }
    [ "$(mzd_bytes "$root/jci-autoupdate")" = 0 ] || {
        mzd_log "ERROR: jci-autoupdate must be empty"
        return 1
    }
    [ "$(tr -d '\r\n' < "$root/TOUCHTUNE.ID")" = "touchtune-oss-v2" ] || {
        mzd_log "ERROR: TouchTune media identity is invalid"
        return 1
    }
    mzd_log "verified the complete TouchTune USB payload"
}

mzd_watchdog_write() { printf '%s\n' "$1" > "$MZD_WATCHDOG_VALUE"; }
mzd_watchdog_read() { tr -d '\r\n' < "$MZD_WATCHDOG_VALUE"; }

mzd_root_is_read_only() {
    [ -r "$MZD_MOUNTS_FILE" ] || return 1
    awk '
        $2 == "/" {
            found = 0
            count = split($4, option, ",")
            for (i = 1; i <= count; i++) if (option[i] == "ro") found = 1
        }
        END { exit found ? 0 : 1 }
    ' "$MZD_MOUNTS_FILE"
}

mzd_prepare_mutation() {
    [ "$MZD_ROOT_WRITABLE" = 0 ] || return 0
    if [ "$MZD_TEST_MODE" != "1" ]; then
        mzd_log "remounting root read-write"
        MZD_ROOT_WRITABLE=1
        mount -o rw,remount / || return 1
        if [ -e "$MZD_WATCHDOG_VALUE" ]; then
            MZD_WATCHDOG_DISABLED=1
            mzd_watchdog_write 1 || return 1
            [ "$(mzd_watchdog_read)" = 1 ] || return 1
        fi
    else
        MZD_ROOT_WRITABLE=1
    fi
}

mzd_finalize() {
    local failures=0
    sync || failures=$((failures + 1))
    if [ "$MZD_ROOT_WRITABLE" = 1 ]; then
        if [ "$MZD_TEST_MODE" = "1" ]; then
            MZD_ROOT_WRITABLE=0
        else
            mzd_log "remounting root read-only"
            if mount -o ro,remount / && mzd_root_is_read_only; then
                MZD_ROOT_WRITABLE=0
            else
                mzd_log "ERROR: could not remount root read-only"
                failures=$((failures + 1))
            fi
        fi
    fi
    if [ "$MZD_WATCHDOG_DISABLED" = 1 ]; then
        mzd_log "re-enabling watchdog"
        if mzd_watchdog_write 0 && [ "$(mzd_watchdog_read)" = 0 ]; then
            MZD_WATCHDOG_DISABLED=0
        else
            mzd_log "ERROR: could not verify watchdog re-enable"
            failures=$((failures + 1))
        fi
    fi
    sync || failures=$((failures + 1))
    [ "$failures" -eq 0 ]
}

mzd_sm_has_oem_aa() {
    local path="${1:-$MZD_SM_CONF}"
    mzd_require_regular_file "$path" || return 1
    awk -v tag="$MZD_OEM_AA_TAG" '
        /<service[^>]*name="jciAAPA"[^>]*>/ { in_aa=1; next }
        in_aa && /<\/service>/ { in_aa=0; next }
        in_aa && index($0, tag) > 0 { found=1 }
        END { exit found ? 0 : 1 }
    ' "$path"
}

mzd_record_sm_attrs() {
    local path="$1" mode uid gid
    mode=$(mzd_mode "$path") && uid=$(mzd_uid "$path") && gid=$(mzd_gid "$path") || return 1
    case "$mode" in [0-7][0-7][0-7]|[0-7][0-7][0-7][0-7]) ;; *) return 1 ;; esac
    case "$uid" in ''|*[!0-9]*) return 1 ;; esac
    case "$gid" in ''|*[!0-9]*) return 1 ;; esac
    MZD_SM_MODE=$mode
    MZD_SM_UID=$uid
    MZD_SM_GID=$gid
}

mzd_is_elf_binary() {
    local path="$1" magic
    mzd_require_regular_file "$path" || return 1
    magic=$(od -An -tx1 -N4 "$path" 2>/dev/null | tr -d ' \t\r\n' | tr 'A-F' 'a-f') || return 1
    [ "$magic" = "7f454c46" ]
}

# Detect and verify optional Bring-Your-Own oem-aa-mod companion binary on USB.
# Returns: 0 = valid companion present, 1 = absent (skip), 2 = invalid/incomplete (refuse).
mzd_oem_aa_check_usb() {
    local usb_root="$1" dir so sha_file expected extra actual
    dir="$usb_root/oem-aa-mod"
    so="$dir/libpatch-blmjciaapa.so"
    sha_file="$dir/SHA256"
    MZD_OEM_AA_USB_PRESENT=0
    MZD_OEM_AA_USB_SO=""
    MZD_OEM_AA_USB_SHA=""

    if [ ! -e "$so" ] && [ ! -L "$so" ] && [ ! -e "$sha_file" ] && [ ! -L "$sha_file" ]; then
        return 1
    fi
    mzd_require_real_dir "$dir" || {
        mzd_log "ERROR: oem-aa-mod path on USB is not a real directory"
        return 2
    }
    mzd_require_regular_file "$so" || {
        mzd_log "ERROR: oem-aa-mod/libpatch-blmjciaapa.so is missing or invalid"
        return 2
    }
    mzd_require_regular_file "$sha_file" || {
        mzd_log "ERROR: oem-aa-mod/SHA256 is required alongside libpatch-blmjciaapa.so"
        return 2
    }
    read -r expected extra < "$sha_file" || {
        mzd_log "ERROR: could not read oem-aa-mod/SHA256"
        return 2
    }
    [ -z "$extra" ] && [ "${#expected}" -eq 64 ] || {
        mzd_log "ERROR: oem-aa-mod/SHA256 must contain one 64-hex SHA-256 digest"
        return 2
    }
    case "$expected" in *[!0-9a-fA-F]*)
        mzd_log "ERROR: oem-aa-mod/SHA256 contains non-hex characters"
        return 2
    ;; esac
    expected=$(printf '%s\n' "$expected" | tr 'A-F' 'a-f')
    actual=$(mzd_sha256 "$so") || {
        mzd_log "ERROR: could not hash oem-aa-mod/libpatch-blmjciaapa.so"
        return 2
    }
    if [ "$actual" != "$expected" ]; then
        mzd_log "ERROR: oem-aa-mod SHA-256 mismatch (expected=$expected actual=$actual)"
        return 2
    fi
    if ! mzd_is_elf_binary "$so"; then
        mzd_log "ERROR: oem-aa-mod/libpatch-blmjciaapa.so is not a valid ELF shared library"
        return 2
    fi
    MZD_OEM_AA_USB_PRESENT=1
    MZD_OEM_AA_USB_SO="$so"
    MZD_OEM_AA_USB_SHA="$actual"
    mzd_log "verified optional oem-aa-mod companion binary (sha256=$actual)"
    return 0
}

mzd_discard_sm_backup_stage() {
    local pending="$1"
    [ -e "$pending" ] || [ -L "$pending" ] || return 0
    mzd_require_real_dir "$pending" || return 1
    chmod 0755 "$pending" 2>/dev/null || return 1
    mzd_remove_stage_file "$pending/sm.conf" || return 1
    mzd_remove_stage_file "$pending/metadata" || return 1
    mzd_remove_stage_file "$pending/metadata.sha256" || return 1
    rmdir "$pending"
}

mzd_validate_sm_backup() {
    local dir="${1:-$MZD_SM_BACKUP_DIR}" meta format path digest bytes meta_digest meta_name meta_extra
    meta="$dir/metadata"
    mzd_require_real_dir "$dir" || return 1
    mzd_require_regular_file "$dir/sm.conf" || return 1
    mzd_require_regular_file "$meta" || return 1
    mzd_require_regular_file "$dir/metadata.sha256" || return 1
    read -r meta_digest meta_name meta_extra < "$dir/metadata.sha256" || return 1
    [ "$meta_name" = metadata ] && [ -z "$meta_extra" ] || return 1
    [ "$(mzd_sha256 "$meta")" = "$meta_digest" ] || return 1
    format=$(mzd_meta_value format "$meta") || return 1
    path=$(mzd_meta_value path "$meta") || return 1
    digest=$(mzd_meta_value sha256 "$meta") || return 1
    bytes=$(mzd_meta_value bytes "$meta") || return 1
    [ "$format" = touchtune-sm-backup-v1 ] && [ "$path" = /jci/sm/sm.conf ] || return 1
    [ "$(mzd_sha256 "$dir/sm.conf")" = "$digest" ] && [ "$(mzd_bytes "$dir/sm.conf")" = "$bytes" ] || return 1
    [ "$(mzd_mode "$dir")" = 755 ] && [ "$(mzd_mode "$dir/sm.conf")" = 444 ] && [ "$(mzd_mode "$meta")" = 444 ]
}

mzd_ensure_sm_backup() {
    local parent pending digest bytes meta_digest
    if [ -e "$MZD_SM_BACKUP_DIR" ] || [ -L "$MZD_SM_BACKUP_DIR" ]; then
        if ! mzd_validate_sm_backup; then
            mzd_log "ERROR: TouchTune sm.conf backup is incomplete or corrupt"
            return 1
        fi
        mzd_log "validated existing TouchTune sm.conf backup"
        return 0
    fi
    parent="$MZD_BACKUP_ROOT"
    pending="$parent/.sm-conf.pending"
    mzd_discard_sm_backup_stage "$pending" || return 1
    MZD_SM_BACKUP_STAGE="$pending"
    mkdir "$pending" || return 1
    cp -p "$MZD_SM_CONF" "$pending/sm.conf" || { mzd_discard_sm_backup_stage "$pending" || true; return 1; }
    digest=$(mzd_sha256 "$pending/sm.conf") || { mzd_discard_sm_backup_stage "$pending" || true; return 1; }
    bytes=$(mzd_bytes "$pending/sm.conf") || { mzd_discard_sm_backup_stage "$pending" || true; return 1; }
    cat > "$pending/metadata" <<EOF || { mzd_discard_sm_backup_stage "$pending" || true; return 1; }
format=touchtune-sm-backup-v1
path=/jci/sm/sm.conf
sha256=$digest
bytes=$bytes
mode=$MZD_SM_MODE
uid=$MZD_SM_UID
gid=$MZD_SM_GID
EOF
    meta_digest=$(mzd_sha256 "$pending/metadata") || { mzd_discard_sm_backup_stage "$pending" || true; return 1; }
    printf '%s  metadata\n' "$meta_digest" > "$pending/metadata.sha256" || { mzd_discard_sm_backup_stage "$pending" || true; return 1; }
    chmod 0444 "$pending/sm.conf" "$pending/metadata" "$pending/metadata.sha256" || return 1
    mzd_fsync_file "$pending/sm.conf" && mzd_fsync_file "$pending/metadata" && mzd_fsync_file "$pending/metadata.sha256" || return 1
    chmod 0755 "$pending" && mzd_fsync_dir "$pending" || return 1
    if ! mzd_validate_sm_backup "$pending"; then
        mzd_discard_sm_backup_stage "$pending" || true
        return 1
    fi
    mv "$pending" "$MZD_SM_BACKUP_DIR" || { mzd_discard_sm_backup_stage "$pending" || true; return 1; }
    MZD_SM_BACKUP_STAGE=
    mzd_fsync_dir "$MZD_SM_BACKUP_DIR" && mzd_fsync_dir "$parent" || return 1
    mzd_validate_sm_backup || return 1
    mzd_log "created write-once TouchTune sm.conf backup"
}

mzd_transform_sm_conf() {
    local source="$1" destination="$2" direction="$3"
    case "$direction" in
        install)
            awk -v tag="$MZD_OEM_AA_TAG" '
                /<service[^>]*name="jciAAPA"[^>]*>/ {
                    count++
                    in_aa=1
                    has_tag=0
                    print
                    next
                }
                in_aa && index($0, tag) > 0 {
                    has_tag=1
                    print
                    next
                }
                in_aa && /<\/service>/ {
                    closed++
                    if (!has_tag) {
                        print "        " tag
                    }
                    in_aa=0
                    print
                    next
                }
                { print }
                END {
                    if (count != 1 || closed != 1) exit 42
                }
            ' "$source" > "$destination"
            ;;
        uninstall)
            awk -v tag="$MZD_OEM_AA_TAG" '
                /<service[^>]*name="jciAAPA"[^>]*>/ {
                    in_aa=1
                    print
                    next
                }
                in_aa && index($0, tag) > 0 {
                    next
                }
                in_aa && /<\/service>/ {
                    in_aa=0
                    print
                    next
                }
                { print }
            ' "$source" > "$destination"
            ;;
        *) return 1 ;;
    esac
}

mzd_stage_oem_aa_so() {
    local candidate
    mkdir -p "$MZD_OEM_AA_DIR" || return 1
    candidate="$MZD_OEM_AA_DIR/.libpatch-blmjciaapa.so.touchtune.new"
    mzd_remove_stage_file "$candidate" || return 1
    MZD_OEM_AA_STAGE="$candidate"
    cp "$MZD_OEM_AA_USB_SO" "$candidate" || return 1
    chmod 0755 "$candidate" || return 1
    [ "$(mzd_sha256 "$candidate")" = "$MZD_OEM_AA_USB_SHA" ] || return 1
    mzd_fsync_file "$candidate" || return 1
}

mzd_publish_oem_aa_so() {
    [ -n "$MZD_OEM_AA_STAGE" ] || return 1
    mv -f "$MZD_OEM_AA_STAGE" "$MZD_OEM_AA_TARGET" || return 1
    MZD_OEM_AA_STAGE=
    mzd_fsync_dir "$MZD_OEM_AA_DIR" || return 1
    [ "$(mzd_sha256 "$MZD_OEM_AA_TARGET")" = "$MZD_OEM_AA_USB_SHA" ] || return 1
    mzd_log "published and verified oem-aa-mod shim at $MZD_OEM_AA_TARGET"
}

mzd_stage_sm_conf() {
    local direction="$1" parent candidate
    parent=$(dirname "$MZD_SM_CONF")
    candidate="$parent/.sm.conf.touchtune.new"
    mzd_remove_stage_file "$candidate" || return 1
    MZD_SM_STAGE="$candidate"
    if [ "$direction" = restore_backup ]; then
        mzd_validate_sm_backup || return 1
        cp "$MZD_SM_BACKUP_FILE" "$candidate" || return 1
    else
        mzd_transform_sm_conf "$MZD_SM_CONF" "$candidate" "$direction" || {
            mzd_log "ERROR: could not safely update <service name=\"jciAAPA\"> in $MZD_SM_CONF"
            return 1
        }
    fi
    chmod "$MZD_SM_MODE" "$candidate" || return 1
    chown "$MZD_SM_UID:$MZD_SM_GID" "$candidate" || return 1
    mzd_fsync_file "$candidate" || return 1
}

mzd_publish_sm_conf() {
    local parent
    [ -n "$MZD_SM_STAGE" ] || return 1
    parent=$(dirname "$MZD_SM_CONF")
    mv -f "$MZD_SM_STAGE" "$MZD_SM_CONF" || return 1
    MZD_SM_STAGE=
    mzd_fsync_dir "$parent" || return 1
    mzd_log "published updated $MZD_SM_CONF"
}

mzd_suite_note_applied() {
    if [ -n "$MZD_SUITE_APPLIED" ]; then MZD_SUITE_APPLIED="$MZD_SUITE_APPLIED,$1"; else MZD_SUITE_APPLIED="$1"; fi
}

mzd_suite_note_skipped() {
    if [ -n "$MZD_SUITE_SKIPPED" ]; then MZD_SUITE_SKIPPED="$MZD_SUITE_SKIPPED,$1"; else MZD_SUITE_SKIPPED="$1"; fi
}

# Strictly parse optional KEY=0|1 config file on the USB root without eval/source.
# Returns: 0 = ok (present or absent), 2 = unsafe/invalid conflict or unreadable config.
mzd_load_suite_conf() {
    local usb_root="$1" conf_file line key val
    conf_file="$usb_root/touchtune.conf"
    MZD_CONF_PRESENT=0
    if [ ! -e "$conf_file" ] && [ ! -L "$conf_file" ]; then
        return 0
    fi
    mzd_require_regular_file "$conf_file" || {
        mzd_log "ERROR: touchtune.conf on USB is not a regular readable file"
        return 2
    }
    MZD_CONF_PRESENT=1
    while IFS= read -r line || [ -n "$line" ]; do
        line=$(printf '%s' "$line" | tr -d '\r')
        case "$line" in
            ''|'#'*|';'*) continue ;;
        esac
        case "$line" in
            *=*) ;;
            *)
                mzd_log "WARNING: ignoring malformed line in touchtune.conf"
                continue
                ;;
        esac
        key=${line%%=*}
        val=${line#*=}
        key=$(printf '%s' "$key" | tr -d ' \t')
        val=$(printf '%s' "$val" | tr -d ' \t')
        case "$val" in
            0|1) ;;
            *)
                mzd_log "WARNING: ignoring non-boolean value for $key in touchtune.conf"
                continue
                ;;
        esac
        case "$key" in
            TOUCH_WHILE_MOVING) MZD_CONF_TOUCH_WHILE_MOVING="$val" ;;
            OEM_AA_MOD) MZD_CONF_OEM_AA_MOD="$val" ;;
            FAST_BOOT) MZD_CONF_FAST_BOOT="$val" ;;
            EARLY_CARPLAY) MZD_CONF_EARLY_CARPLAY="$val" ;;
            RELIABILITY_PATCHES) MZD_CONF_RELIABILITY_PATCHES="$val" ;;
            DISABLE_CD) MZD_CONF_DISABLE_CD="$val" ;;
            DISABLE_DVD) MZD_CONF_DISABLE_DVD="$val" ;;
            DISABLE_TV) MZD_CONF_DISABLE_TV="$val" ;;
            DISABLE_SIRIUSXM) MZD_CONF_DISABLE_SIRIUSXM="$val" ;;
            DISABLE_STITCHER) MZD_CONF_DISABLE_STITCHER="$val" ;;
            DISABLE_AHA) MZD_CONF_DISABLE_AHA="$val" ;;
            DISABLE_PANDORA) MZD_CONF_DISABLE_PANDORA="$val" ;;
            DISABLE_TRAFFIC) MZD_CONF_DISABLE_TRAFFIC="$val" ;;
            DISABLE_WEATHER) MZD_CONF_DISABLE_WEATHER="$val" ;;
            DISABLE_UI_TRANSITIONS) MZD_CONF_DISABLE_UI_TRANSITIONS="$val" ;;
            DISABLE_VERBOSE_LOGS) MZD_CONF_DISABLE_VERBOSE_LOGS="$val" ;;
            SKIP_DISCLAIMER) MZD_CONF_SKIP_DISCLAIMER="$val" ;;
            SKIP_BOOT_ANIM) MZD_CONF_SKIP_BOOT_ANIM="$val" ;;
            REMOVE_CAMERA_WARNING) MZD_CONF_REMOVE_CAMERA_WARNING="$val" ;;
            DISABLE_MENU_BEEPS) MZD_CONF_DISABLE_MENU_BEEPS="$val" ;;
            FAST_LIST_LOOP) MZD_CONF_FAST_LIST_LOOP="$val" ;;
            GHOST_TOUCH_LOCK) MZD_CONF_GHOST_TOUCH_LOCK="$val" ;;
            *)
                mzd_log "WARNING: ignoring unknown touchtune.conf key: $key"
                ;;
        esac
    done < "$conf_file"
    if [ "$MZD_CONF_GHOST_TOUCH_LOCK" = 1 ] && [ "$MZD_CONF_TOUCH_WHILE_MOVING" = 1 ]; then
        mzd_log "ERROR: GHOST_TOUCH_LOCK=1 conflicts with TOUCH_WHILE_MOVING=1; disable one in touchtune.conf"
        return 2
    fi
    mzd_log "loaded touchtune.conf (touch=$MZD_CONF_TOUCH_WHILE_MOVING aa=$MZD_CONF_OEM_AA_MOD fast_boot=$MZD_CONF_FAST_BOOT early_cp=$MZD_CONF_EARLY_CARPLAY traffic_off=$MZD_CONF_DISABLE_TRAFFIC weather_off=$MZD_CONF_DISABLE_WEATHER no_css_anim=$MZD_CONF_DISABLE_UI_TRANSITIONS quiet_logs=$MZD_CONF_DISABLE_VERBOSE_LOGS disclaimer=$MZD_CONF_SKIP_DISCLAIMER cam_warn=$MZD_CONF_REMOVE_CAMERA_WARNING beeps=$MZD_CONF_DISABLE_MENU_BEEPS list_loop=$MZD_CONF_FAST_LIST_LOOP ghost_lock=$MZD_CONF_GHOST_TOUCH_LOCK)"
    return 0
}

mzd_sm_suite_requested() {
    [ "$MZD_CONF_FAST_BOOT" = 1 ] || \
    [ "$MZD_CONF_EARLY_CARPLAY" = 1 ] || \
    [ "$MZD_CONF_DISABLE_CD" = 1 ] || \
    [ "$MZD_CONF_DISABLE_DVD" = 1 ] || \
    [ "$MZD_CONF_DISABLE_TV" = 1 ] || \
    [ "$MZD_CONF_DISABLE_SIRIUSXM" = 1 ] || \
    [ "$MZD_CONF_DISABLE_STITCHER" = 1 ] || \
    [ "$MZD_CONF_DISABLE_AHA" = 1 ] || \
    [ "$MZD_CONF_DISABLE_PANDORA" = 1 ] || \
    [ "$MZD_CONF_DISABLE_TRAFFIC" = 1 ] || \
    [ "$MZD_CONF_DISABLE_WEATHER" = 1 ]
}

mzd_sm_has_suite_markers() {
    local path="${1:-$MZD_SM_CONF}"
    mzd_require_regular_file "$path" || return 1
    grep -qE 'TOUCHTUNE_DISABLED_|TOUCHTUNE_FAST_BOOT|TOUCHTUNE_EARLY_CARPLAY' "$path"
}

# Build disabled service regex list from touchtune.conf.
mzd_sm_disabled_service_tags() {
    local tags=""
    [ "$MZD_CONF_DISABLE_CD" = 1 ] && tags="${tags}CD:cd,jciCD,cdu,CD "
    [ "$MZD_CONF_DISABLE_DVD" = 1 ] && tags="${tags}DVD:dvd,jciDVD,DVD "
    [ "$MZD_CONF_DISABLE_TV" = 1 ] && tags="${tags}TV:tv,jciTV,tvtuner,TV "
    [ "$MZD_CONF_DISABLE_SIRIUSXM" = 1 ] && tags="${tags}SIRIUSXM:xm,sxm,siriusxm,jciSXM,jciXM "
    [ "$MZD_CONF_DISABLE_STITCHER" = 1 ] && tags="${tags}STITCHER:stitcher,jciStitcher "
    [ "$MZD_CONF_DISABLE_AHA" = 1 ] && tags="${tags}AHA:aha,aharadio,jciAha "
    [ "$MZD_CONF_DISABLE_PANDORA" = 1 ] && tags="${tags}PANDORA:pandora,jciPandora "
    [ "$MZD_CONF_DISABLE_TRAFFIC" = 1 ] && tags="${tags}TRAFFIC:traffic,jciTraffic,tmc,jciTMC,hdtraffic,xmtraffic,sxmTraffic "
    [ "$MZD_CONF_DISABLE_WEATHER" = 1 ] && tags="${tags}WEATHER:weather,jciWeather,xmweather,sxmWeather,travellink,jciTravelLink "
    printf '%s' "$tags"
}

# Compose optional oem-aa-mod + service disables + fast-boot + early-carplay into one
# deterministic sm.conf transform starting from the original or live file.
mzd_transform_sm_conf_suite() {
    local source="$1" destination="$2" include_aa="$3"
    local disable_spec
    disable_spec=$(mzd_sm_disabled_service_tags)
    awk -v tag="$MZD_OEM_AA_TAG" \
        -v include_aa="$include_aa" \
        -v disable_spec="$disable_spec" \
        -v fast_boot="$MZD_CONF_FAST_BOOT" \
        -v early_cp="$MZD_CONF_EARLY_CARPLAY" '
        function parse_disables(spec,    n, i, pair, sep, label, names, m, j) {
            n = split(spec, pair, " ")
            for (i = 1; i <= n; i++) {
                if (pair[i] == "") continue
                sep = index(pair[i], ":")
                if (sep <= 1) continue
                label = substr(pair[i], 1, sep - 1)
                m = split(substr(pair[i], sep + 1), names, ",")
                for (j = 1; j <= m; j++) {
                    if (names[j] != "") disable_map[names[j]] = label
                }
            }
        }
        function extract_name(line,    s, r) {
            s = index(line, "name=\"")
            if (s == 0) return ""
            r = substr(line, s + 6)
            s = index(r, "\"")
            if (s == 0) return ""
            return substr(r, 1, s - 1)
        }
        BEGIN {
            parse_disables(disable_spec)
            in_aa = 0; has_aa_tag = 0; aa_open = 0; aa_close = 0
            in_disabled = 0; disabled_label = ""
            skip_comment = 0
        }
        # Strip prior TouchTune-generated wrapper comments only if present so repair is idempotent.
        /<!-- TOUCHTUNE_DISABLED_[A-Z0-9_]+ -->/ { next }
        /<!-- \/TOUCHTUNE_DISABLED_[A-Z0-9_]+ -->/ { next }
        /<!-- TOUCHTUNE_FAST_BOOT -->/ { next }
        /<!-- TOUCHTUNE_EARLY_CARPLAY -->/ { next }
        {
            line = $0
            # Unwrap previously commented service blocks created by TouchTune.
            if (line ~ /^<!-- TOUCHTUNE_DISABLED_BLOCK /) { next }
            if (line ~ /^TOUCHTUNE_DISABLED_END -->$/) { next }
        }
        include_aa == "1" && /<service[^>]*name="jciAAPA"[^>]*>/ {
            aa_open++
            in_aa = 1
            has_aa_tag = 0
            print line
            next
        }
        include_aa == "1" && in_aa && index(line, tag) > 0 {
            has_aa_tag = 1
            print line
            next
        }
        include_aa == "1" && in_aa && /<\/service>/ {
            aa_close++
            if (!has_aa_tag) {
                print "        " tag
            }
            in_aa = 0
            print line
            next
        }
        !in_disabled && line ~ /<service[^>]*name="[^"]+"/ {
            sname = extract_name(line)
            if (sname != "" && (sname in disable_map)) {
                disabled_label = disable_map[sname]
                disabled_hit[disabled_label] = 1
                print "    <!-- TOUCHTUNE_DISABLED_BLOCK " disabled_label " -->"
                print "    <!-- " line
                if (line ~ /\/>[ \t]*$/ || line ~ /<\/service>[ \t]*$/) {
                    print "    -->"
                    print "    <!-- /TOUCHTUNE_DISABLED_" disabled_label " -->"
                } else {
                    in_disabled = 1
                }
                next
            }
            if (fast_boot == "1" && (sname == "jciTelemetry" || sname == "telemetry" || sname == "jciDiag" || sname == "diag" || sname == "jciWifi")) {
                if (line !~ /priority=/) {
                    sub(/<service /, "<service priority=\"low\" ", line)
                    print "    <!-- TOUCHTUNE_FAST_BOOT -->"
                    print line
                    next
                }
            }
            if (early_cp == "1" && (sname == "jciCarPlay" || sname == "carplay" || sname == "CarPlay")) {
                if (line !~ /priority=/) {
                    sub(/<service /, "<service priority=\"high\" ", line)
                    print "    <!-- TOUCHTUNE_EARLY_CARPLAY -->"
                    print line
                    next
                }
            }
        }
        in_disabled {
            if (line ~ /<\/service>/) {
                print "    " line " -->"
                print "    <!-- /TOUCHTUNE_DISABLED_" disabled_label " -->"
                in_disabled = 0
                disabled_label = ""
            } else {
                print line
            }
            next
        }
        { print line }
        END {
            if (in_disabled) exit 43
            if (include_aa == "1" && (aa_open != 1 || aa_close != 1)) exit 42
        }
    ' "$source" > "$destination"
}

# Generic write-once verified backup helpers for suite target files.
mzd_discard_file_backup_stage() {
    local pending="$1" filename="$2"
    [ -e "$pending" ] || [ -L "$pending" ] || return 0
    mzd_require_real_dir "$pending" || return 1
    chmod 0755 "$pending" 2>/dev/null || return 1
    mzd_remove_stage_file "$pending/$filename" || return 1
    mzd_remove_stage_file "$pending/metadata" || return 1
    mzd_remove_stage_file "$pending/metadata.sha256" || return 1
    rmdir "$pending"
}

mzd_validate_file_backup() {
    local dir="$1" filename="$2" expected_path="$3" meta format path digest bytes meta_digest meta_name meta_extra
    meta="$dir/metadata"
    mzd_require_real_dir "$dir" || return 1
    mzd_require_regular_file "$dir/$filename" || return 1
    mzd_require_regular_file "$meta" || return 1
    mzd_require_regular_file "$dir/metadata.sha256" || return 1
    read -r meta_digest meta_name meta_extra < "$dir/metadata.sha256" || return 1
    [ "$meta_name" = metadata ] && [ -z "$meta_extra" ] || return 1
    [ "$(mzd_sha256 "$meta")" = "$meta_digest" ] || return 1
    format=$(mzd_meta_value format "$meta") || return 1
    path=$(mzd_meta_value path "$meta") || return 1
    digest=$(mzd_meta_value sha256 "$meta") || return 1
    bytes=$(mzd_meta_value bytes "$meta") || return 1
    [ "$format" = touchtune-file-backup-v1 ] && [ "$path" = "$expected_path" ] || return 1
    [ "$(mzd_sha256 "$dir/$filename")" = "$digest" ] && [ "$(mzd_bytes "$dir/$filename")" = "$bytes" ] || return 1
    [ "$(mzd_mode "$dir")" = 755 ] && [ "$(mzd_mode "$dir/$filename")" = 444 ] && [ "$(mzd_mode "$meta")" = 444 ]
}

mzd_ensure_file_backup() {
    local target="$1" backup_dir="$2" filename="$3" expected_path="$4"
    local parent pending mode uid gid digest bytes meta_digest
    if [ -e "$backup_dir" ] || [ -L "$backup_dir" ]; then
        mzd_validate_file_backup "$backup_dir" "$filename" "$expected_path" || {
            mzd_log "ERROR: TouchTune backup is incomplete or corrupt: $backup_dir"
            return 1
        }
        return 0
    fi
    parent="$MZD_BACKUP_ROOT"
    pending="$parent/.${filename}.pending"
    mzd_discard_file_backup_stage "$pending" "$filename" || return 1
    MZD_SUITE_BACKUP_STAGE="$pending:$filename"
    mode=$(mzd_mode "$target") && uid=$(mzd_uid "$target") && gid=$(mzd_gid "$target") || return 1
    mkdir "$pending" || return 1
    cp -p "$target" "$pending/$filename" || { mzd_discard_file_backup_stage "$pending" "$filename" || true; MZD_SUITE_BACKUP_STAGE=; return 1; }
    digest=$(mzd_sha256 "$pending/$filename") || { mzd_discard_file_backup_stage "$pending" "$filename" || true; MZD_SUITE_BACKUP_STAGE=; return 1; }
    bytes=$(mzd_bytes "$pending/$filename") || { mzd_discard_file_backup_stage "$pending" "$filename" || true; MZD_SUITE_BACKUP_STAGE=; return 1; }
    cat > "$pending/metadata" <<EOF || { mzd_discard_file_backup_stage "$pending" "$filename" || true; MZD_SUITE_BACKUP_STAGE=; return 1; }
format=touchtune-file-backup-v1
path=$expected_path
sha256=$digest
bytes=$bytes
mode=$mode
uid=$uid
gid=$gid
EOF
    meta_digest=$(mzd_sha256 "$pending/metadata") || { mzd_discard_file_backup_stage "$pending" "$filename" || true; MZD_SUITE_BACKUP_STAGE=; return 1; }
    printf '%s  metadata\n' "$meta_digest" > "$pending/metadata.sha256" || { mzd_discard_file_backup_stage "$pending" "$filename" || true; MZD_SUITE_BACKUP_STAGE=; return 1; }
    chmod 0444 "$pending/$filename" "$pending/metadata" "$pending/metadata.sha256" || return 1
    mzd_fsync_file "$pending/$filename" && mzd_fsync_file "$pending/metadata" && mzd_fsync_file "$pending/metadata.sha256" || return 1
    chmod 0755 "$pending" && mzd_fsync_dir "$pending" || return 1
    mzd_validate_file_backup "$pending" "$filename" "$expected_path" || {
        mzd_discard_file_backup_stage "$pending" "$filename" || true
        MZD_SUITE_BACKUP_STAGE=
        return 1
    }
    mv "$pending" "$backup_dir" || { mzd_discard_file_backup_stage "$pending" "$filename" || true; MZD_SUITE_BACKUP_STAGE=; return 1; }
    MZD_SUITE_BACKUP_STAGE=
    mzd_fsync_dir "$backup_dir" && mzd_fsync_dir "$parent" || return 1
    mzd_validate_file_backup "$backup_dir" "$filename" "$expected_path" || return 1
    mzd_log "created write-once TouchTune backup for $expected_path"
}

mzd_restore_file_from_backup() {
    local target="$1" backup_dir="$2" filename="$3" expected_path="$4"
    local parent candidate mode uid gid
    mzd_validate_file_backup "$backup_dir" "$filename" "$expected_path" || return 1
    mode=$(mzd_meta_value mode "$backup_dir/metadata") || return 1
    uid=$(mzd_meta_value uid "$backup_dir/metadata") || return 1
    gid=$(mzd_meta_value gid "$backup_dir/metadata") || return 1
    parent=$(dirname "$target")
    candidate="$parent/.${filename}.touchtune.restore"
    mzd_remove_stage_file "$candidate" || return 1
    cp "$backup_dir/$filename" "$candidate" || return 1
    chmod "$mode" "$candidate" || { rm -f "$candidate"; return 1; }
    chown "$uid:$gid" "$candidate" || { rm -f "$candidate"; return 1; }
    mzd_fsync_file "$candidate" || { rm -f "$candidate"; return 1; }
    mv -f "$candidate" "$target" || { rm -f "$candidate"; return 1; }
    mzd_fsync_dir "$parent" || return 1
    mzd_log "restored verified backup for $expected_path"
}

# Atomically publish a transformed text file from source (typically the verified backup).
mzd_publish_transformed_file() {
    local target="$1" backup_dir="$2" filename="$3" expected_path="$4" candidate="$5"
    local parent mode uid gid
    mzd_validate_file_backup "$backup_dir" "$filename" "$expected_path" || return 1
    mode=$(mzd_meta_value mode "$backup_dir/metadata") || return 1
    uid=$(mzd_meta_value uid "$backup_dir/metadata") || return 1
    gid=$(mzd_meta_value gid "$backup_dir/metadata") || return 1
    parent=$(dirname "$target")
    chmod "$mode" "$candidate" || return 1
    chown "$uid:$gid" "$candidate" || return 1
    mzd_fsync_file "$candidate" || return 1
    mv -f "$candidate" "$target" || return 1
    mzd_fsync_dir "$parent" || return 1
}

# Transform systemApp.js safely from the verified backup for disclaimer timer & reliability.
# Real Mazda Connect startup disclaimer timer: this._disclaimerTime.remaining = 3500 -> 100 ms.
mzd_transform_sysapp() {
    local source="$1" destination="$2" skip_disc="$3" reliability="$4"
    awk -v skip_disc="$skip_disc" -v reliability="$reliability" '
        {
            line = $0
            if (skip_disc == "1" && line ~ /this\._disclaimerTime\.remaining[ \t]*=[ \t]*3500([^0-9]|$)/) {
                sub(/3500/, "100 /* TOUCHTUNE_DISCLAIMER */", line)
                disc_hits++
            }
            if (reliability == "1" && line ~ /this\._restartDelay[ \t]*=[ \t]*[0-9]+[ \t]*;/) {
                sub(/=[ \t]*[0-9]+[ \t]*;/, "= 500; /* TOUCHTUNE_RELIABILITY */", line)
                rel_hits++
            }
            print line
        }
        END {
            if (disc_hits > 1 || rel_hits > 1) exit 42
            if ((skip_disc == "1" && disc_hits == 0) && (reliability == "1" && rel_hits == 0)) exit 44
        }
    ' "$source" > "$destination"
}

# Verify a file begins with the standard IVF video container magic ("DKIF").
mzd_is_ivf_file() {
    local path="$1" magic
    mzd_require_regular_file "$path" || return 1
    magic=$(od -An -tx1 -N4 "$path" 2>/dev/null | tr -d ' \t\r\n' | tr 'A-F' 'a-f') || return 1
    [ "$magic" = "444b4946" ]
}

# Validate optional replacement IVF files on USB under boot-anim/ with boot-anim/SHA256.
# Supported files: TranLogo.ivf, LoopLogo.ivf, ExitLogo.ivf.
# Never deletes or zero-truncates live /jci/resources/*.ivf files.
# Returns: 0 = valid replacements present, 1 = absent (skip safely), 2 = invalid (refuse).
mzd_boot_anim_check_usb() {
    local usb_root="$1" dir sha_file expected name extra file actual found=0
    dir="$usb_root/boot-anim"
    sha_file="$dir/SHA256"
    MZD_BOOT_ANIM_USB_FILES=""
    if [ ! -e "$dir" ] && [ ! -L "$dir" ]; then
        return 1
    fi
    mzd_require_real_dir "$dir" || {
        mzd_log "ERROR: boot-anim path on USB is not a real directory"
        return 2
    }
    mzd_require_regular_file "$sha_file" || {
        mzd_log "ERROR: boot-anim/SHA256 is required alongside replacement .ivf files"
        return 2
    }
    while read -r expected name extra; do
        [ -n "$expected" ] || continue
        [ -z "$extra" ] && [ "${#expected}" -eq 64 ] || {
            mzd_log "ERROR: malformed line in boot-anim/SHA256"
            return 2
        }
        case "$expected" in *[!0-9a-fA-F]*)
            mzd_log "ERROR: boot-anim/SHA256 contains non-hex digest"
            return 2
        ;; esac
        case "$name" in
            TranLogo.ivf|LoopLogo.ivf|ExitLogo.ivf) ;;
            *)
                mzd_log "ERROR: unsupported file listed in boot-anim/SHA256: $name"
                return 2
            ;;
        esac
        file="$dir/$name"
        mzd_require_regular_file "$file" || {
            mzd_log "ERROR: boot-anim/$name listed in SHA256 is missing"
            return 2
        }
        expected=$(printf '%s\n' "$expected" | tr 'A-F' 'a-f')
        actual=$(mzd_sha256 "$file") || {
            mzd_log "ERROR: could not hash boot-anim/$name"
            return 2
        }
        if [ "$actual" != "$expected" ]; then
            mzd_log "ERROR: boot-anim/$name SHA-256 mismatch (expected=$expected actual=$actual)"
            return 2
        fi
        if ! mzd_is_ivf_file "$file"; then
            mzd_log "ERROR: boot-anim/$name is not a valid IVF container (missing DKIF header)"
            return 2
        fi
        found=1
        if [ -n "$MZD_BOOT_ANIM_USB_FILES" ]; then
            MZD_BOOT_ANIM_USB_FILES="$MZD_BOOT_ANIM_USB_FILES $name"
        else
            MZD_BOOT_ANIM_USB_FILES="$name"
        fi
    done < "$sha_file"
    if [ "$found" -eq 0 ]; then
        mzd_log "ERROR: boot-anim/SHA256 listed no replacement .ivf files"
        return 2
    fi
    mzd_log "verified replacement boot-anim IVF files: $MZD_BOOT_ANIM_USB_FILES"
    return 0
}

# Transform List2Ctrl.js safely for wrap-around looping and faster hold scrolling.
mzd_transform_list2() {
    local source="$1" destination="$2"
    awk '
        {
            line = $0
            if (line ~ /loop[ \t]*:[ \t]*false/) {
                sub(/false/, "true /* TOUCHTUNE_LIST_LOOP */", line)
                hits++
            } else if (line ~ /this\._scrollLoop[ \t]*=[ \t]*false[ \t]*;/) {
                sub(/false[ \t]*;/, "true; /* TOUCHTUNE_LIST_LOOP */", line)
                hits++
            } else if (line ~ /longPressDelay[ \t]*:[ \t]*[4-9][0-9][0-9]/) {
                sub(/[4-9][0-9][0-9]/, "250 /* TOUCHTUNE_LIST_LOOP */", line)
                hits++
            } else if (line ~ /holdTimeout[ \t]*:[ \t]*[4-9][0-9][0-9]/) {
                sub(/[4-9][0-9][0-9]/, "250 /* TOUCHTUNE_LIST_LOOP */", line)
                hits++
            }
            print line
        }
        END {
            if (hits == 0) exit 44
        }
    ' "$source" > "$destination"
}

# Transform backupparkingAppDict_*.js safely to remove the safety banner text string.
mzd_transform_cam_dict() {
    local source="$1" destination="$2"
    awk '
        {
            line = $0
            if (index(line, "Please Check Surroundings For Safety") > 0) {
                sub("Please Check Surroundings For Safety", "", line)
                hits++
            } else if (index(line, "Check surroundings for safety") > 0) {
                sub("Check surroundings for safety", "", line)
                hits++
            }
            print line
        }
        END {
            if (hits == 0) exit 44
        }
    ' "$source" > "$destination"
}

# Verify a file begins with the standard PNG signature (89 50 4E 47).
mzd_is_png_file() {
    local path="$1" magic
    mzd_require_regular_file "$path" || return 1
    magic=$(od -An -tx1 -N4 "$path" 2>/dev/null | tr -d ' \t\r\n' | tr 'A-F' 'a-f') || return 1
    [ "$magic" = "89504e47" ]
}

# Allowlist safe backup camera overlay filenames under /jci/nativegui/images/.
mzd_cam_png_is_safe_name() {
    case "$1" in
        SafetyText_*.png)
            case "$1" in *[!A-Za-z0-9._-]*) return 1 ;; *) return 0 ;; esac
            ;;
        *) return 1 ;;
    esac
}

# Write a valid 68-byte 1x1 transparent RGBA PNG (pure POSIX octal escapes).
# Prevents nativegui missing-image errors while removing the visible warning banner.
mzd_write_transparent_png() {
    local dest="$1"
    printf '\211\120\116\107\015\012\032\012\000\000\000\015\111\110\104\122\000\000\000\001\000\000\000\001\010\006\000\000\000\037\025\304\211\000\000\000\013\111\104\101\124\170\332\143\140\000\002\000\000\005\000\001\351\372\334\330\000\000\000\000\111\105\116\104\256\102\140\202' > "$dest" || return 1
    mzd_is_png_file "$dest" && [ "$(mzd_bytes "$dest")" = "68" ]
}

# Transform play_beep.sh (or ButtonCtrl.js) safely to mute UI beeps without touching safety chimes.
mzd_transform_beep_script() {
    local source="$1" destination="$2"
    awk '
        NR == 1 {
            print
            if ($0 ~ /^#!/) {
                print "exit 0 # TOUCHTUNE_NO_BEEPS"
                inserted = 1
            }
            next
        }
        $0 == "exit 0 # TOUCHTUNE_NO_BEEPS" { next }
        { print }
        END {
            if (!inserted) exit 44
        }
    ' "$source" > "$destination"
}

mzd_transform_button_ctrl() {
    local source="$1" destination="$2"
    awk '
        {
            line = $0
            if (line ~ /beep[ \t]*:[ \t]*true/) {
                sub(/true/, "false /* TOUCHTUNE_NO_BEEPS */", line)
                hits++
            } else if (line ~ /this\._beepEnabled[ \t]*=[ \t]*true[ \t]*;/) {
                sub(/true[ \t]*;/, "false; /* TOUCHTUNE_NO_BEEPS */", line)
                hits++
            }
            print line
        }
        END {
            if (hits == 0) exit 44
        }
    ' "$source" > "$destination"
}

mzd_transform_touch_ctrl() {
    local source="$1" destination="$2"
    awk '
        {
            line = $0
            if (line ~ /this\._touchEnabled[ \t]*=[ \t]*true[ \t]*;/) {
                sub(/true[ \t]*;/, "false; /* TOUCHTUNE_GHOST_LOCK */", line)
                hits++
            } else if (line ~ /touchEnabled[ \t]*:[ \t]*true/) {
                sub(/true/, "false /* TOUCHTUNE_GHOST_LOCK */", line)
                hits++
            }
            print line
        }
        END {
            if (hits == 0) exit 44
        }
    ' "$source" > "$destination"
}

# Zero CSS transition/animation durations idempotently without removing transitionend hooks.
mzd_transform_gui_css() {
    local source="$1" destination="$2"
    awk '
        $0 == "/* TOUCHTUNE_NO_TRANSITIONS_START */" { skip = 1; next }
        $0 == "/* TOUCHTUNE_NO_TRANSITIONS_END */" { skip = 0; next }
        !skip { print }
        END {
            print "/* TOUCHTUNE_NO_TRANSITIONS_START */"
            print "*, *::before, *::after {"
            print "    transition-duration: 0ms !important;"
            print "    transition-delay: 0ms !important;"
            print "    animation-duration: 0ms !important;"
            print "    animation-delay: 0ms !important;"
            print "    -o-transition-duration: 0ms !important;"
            print "    -o-transition-delay: 0ms !important;"
            print "    -o-animation-duration: 0ms !important;"
            print "    -o-animation-delay: 0ms !important;"
            print "    -webkit-transition-duration: 0ms !important;"
            print "    -webkit-transition-delay: 0ms !important;"
            print "    -webkit-animation-duration: 0ms !important;"
            print "    -webkit-animation-delay: 0ms !important;"
            print "}"
            print "/* TOUCHTUNE_NO_TRANSITIONS_END */"
        }
    ' "$source" > "$destination"
}

# Clamp verbose GUI framework logging settings to error-only levels without removing APIs.
mzd_transform_framework_log() {
    local source="$1" destination="$2"
    awk '
        {
            line = $0
            if (line ~ /logLevel[ \t]*[:=][ \t]*["\x27](debug|info|warn|log|verbose|DEBUG|INFO|WARN|LOG|VERBOSE)["\x27]/) {
                sub(/["\x27](debug|info|warn|log|verbose|DEBUG|INFO|WARN|LOG|VERBOSE)["\x27]/, "\"error\" /* TOUCHTUNE_QUIET_LOGS */", line)
                hits++
            } else if (line ~ /(debugMode|enableDebug)[ \t]*[:=][ \t]*true/) {
                sub(/true/, "false /* TOUCHTUNE_QUIET_LOGS */", line)
                hits++
            }
            print line
        }
        END {
            if (hits == 0) exit 44
        }
    ' "$source" > "$destination"
}

# Clamp verbose shell logger script levels to ERROR without silencing fatal errors.
mzd_transform_log_script() {
    local source="$1" destination="$2"
    awk '
        {
            line = $0
            if (line ~ /^[ \t]*(export[ \t]+)?LOG_LEVEL=(DEBUG|INFO|VERBOSE|NOTICE|debug|info|verbose|notice)([ \t]|$)/) {
                sub(/LOG_LEVEL=(DEBUG|INFO|VERBOSE|NOTICE|debug|info|verbose|notice)/, "LOG_LEVEL=ERROR # TOUCHTUNE_QUIET_LOGS", line)
                hits++
            } else if (line ~ /^[ \t]*(export[ \t]+)?VERBOSE=1([ \t]|$)/) {
                sub(/VERBOSE=1/, "VERBOSE=0 # TOUCHTUNE_QUIET_LOGS", line)
                hits++
            }
            print line
        }
        END {
            if (hits == 0) exit 44
        }
    ' "$source" > "$destination"
}

# Detect and verify optional Bring-Your-Own Meters ARMv7 companion binary on USB.
# Returns: 0 = valid companion present, 1 = absent (skip), 2 = invalid/incomplete (refuse).
mzd_meters_check_usb() {
    local usb_root="$1" dir bin sha_file expected extra actual
    dir="$usb_root/meters"
    bin="$dir/meters-app"
    sha_file="$dir/SHA256"
    MZD_METERS_USB_PRESENT=0
    MZD_METERS_USB_BIN=""
    MZD_METERS_USB_SHA=""

    if [ ! -e "$bin" ] && [ ! -L "$bin" ] && [ ! -e "$sha_file" ] && [ ! -L "$sha_file" ]; then
        return 1
    fi
    mzd_require_real_dir "$dir" || {
        mzd_log "ERROR: meters path on USB is not a real directory"
        return 2
    }
    mzd_require_regular_file "$bin" || {
        mzd_log "ERROR: meters/meters-app is missing or invalid"
        return 2
    }
    mzd_require_regular_file "$sha_file" || {
        mzd_log "ERROR: meters/SHA256 is required alongside meters-app"
        return 2
    }
    read -r expected extra < "$sha_file" || {
        mzd_log "ERROR: could not read meters/SHA256"
        return 2
    }
    [ -z "$extra" ] && [ "${#expected}" -eq 64 ] || {
        mzd_log "ERROR: meters/SHA256 must contain one 64-hex SHA-256 digest"
        return 2
    }
    case "$expected" in *[!0-9a-fA-F]*)
        mzd_log "ERROR: meters/SHA256 contains non-hex characters"
        return 2
    ;; esac
    expected=$(printf '%s\n' "$expected" | tr 'A-F' 'a-f')
    actual=$(mzd_sha256 "$bin") || {
        mzd_log "ERROR: could not hash meters/meters-app"
        return 2
    }
    if [ "$actual" != "$expected" ]; then
        mzd_log "ERROR: meters SHA-256 mismatch (expected=$expected actual=$actual)"
        return 2
    fi
    if ! mzd_is_elf_binary "$bin"; then
        mzd_log "ERROR: meters/meters-app is not a valid ELF binary"
        return 2
    fi
    MZD_METERS_USB_PRESENT=1
    MZD_METERS_USB_BIN="$bin"
    MZD_METERS_USB_SHA="$actual"
    mzd_log "verified optional meters-app companion binary (sha256=$actual)"
    return 0
}

mzd_stage_meters_bin() {
    local candidate
    mkdir -p "$MZD_METERS_DIR" || return 1
    candidate="$MZD_METERS_DIR/.meters-app.touchtune.new"
    mzd_remove_stage_file "$candidate" || return 1
    MZD_METERS_STAGE="$candidate"
    cp "$MZD_METERS_USB_BIN" "$candidate" || return 1
    chmod 0755 "$candidate" || return 1
    [ "$(mzd_sha256 "$candidate")" = "$MZD_METERS_USB_SHA" ] || return 1
    mzd_fsync_file "$candidate" || return 1
}

mzd_publish_meters_bin() {
    [ -n "$MZD_METERS_STAGE" ] || return 1
    mv -f "$MZD_METERS_STAGE" "$MZD_METERS_TARGET" || return 1
    MZD_METERS_STAGE=
    mzd_fsync_dir "$MZD_METERS_DIR" || return 1
    [ "$(mzd_sha256 "$MZD_METERS_TARGET")" = "$MZD_METERS_USB_SHA" ] || return 1
    mzd_log "published and verified meters-app at $MZD_METERS_TARGET"
}

mzd_stage_sm_conf_suite() {
    local include_aa="$1" parent candidate source rc=0
    parent=$(dirname "$MZD_SM_CONF")
    candidate="$parent/.sm.conf.touchtune.new"
    mzd_remove_stage_file "$candidate" || return 1
    MZD_SM_STAGE="$candidate"
    if [ -f "$MZD_SM_BACKUP_FILE" ]; then
        mzd_validate_sm_backup || return 1
        source="$MZD_SM_BACKUP_FILE"
    else
        source="$MZD_SM_CONF"
    fi
    mzd_transform_sm_conf_suite "$source" "$candidate" "$include_aa" || rc=$?
    if [ "$rc" -ne 0 ]; then
        mzd_log "ERROR: could not safely update /jci/sm/sm.conf (rc=$rc)"
        return 1
    fi
    chmod "$MZD_SM_MODE" "$candidate" || return 1
    chown "$MZD_SM_UID:$MZD_SM_GID" "$candidate" || return 1
    mzd_fsync_file "$candidate" || return 1
}

mzd_reboot() {
    [ "$MZD_TEST_MODE" = "1" ] && { mzd_log "test mode: skipping reboot"; return 0; }
    local reply status
    [ -x /usr/bin/dbus-send ] || { mzd_log "ERROR: Mazda SafeReboot client is unavailable"; return 1; }
    reply=$(/usr/bin/dbus-send --address=unix:path=/tmp/dbus_service_socket \
        --print-reply --reply-timeout=5000 --type=method_call \
        --dest=com.jci.blm.system /com/jci/blm/system \
        com.jci.blmsystem.Interface.SafeReboot 2>&1) || {
            mzd_log "ERROR: Mazda SafeReboot request failed: $reply"
            return 1
        }
    status=$(printf '%s\n' "$reply" | awk '$1 == "int32" { print $2; exit }')
    [ "$status" = 100 ] || {
        mzd_log "ERROR: Mazda SafeReboot returned ${status:-no status}; refusing a raw reboot"
        return 1
    }
    mzd_log "Mazda SafeReboot accepted"
}
