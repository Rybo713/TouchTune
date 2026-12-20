#!/bin/sh
# Run the TouchTune transaction. install-patches.sh sources this file.

rollback_touch_transaction() {
    local rollback_failures=0
    mzd_log "rolling back to the verified entry state"
    if mzd_validate_target_common "$MZD_COMMON_TARGET" "$ENTRY_COMMON_STATE"; then
        mzd_log "Common.js already matches the entry state"
    else
        if ! mzd_stage_common "$ENTRY_COMMON_STATE" || ! mzd_publish_common "$ENTRY_COMMON_STATE"; then
            rollback_failures=$((rollback_failures + 1))
        fi
    fi
    mzd_set_nvram bus_bcm_speed_restriction "$ENTRY_BUS_STATE" || rollback_failures=$((rollback_failures + 1))
    mzd_set_nvram lvds_speed_restriction "$ENTRY_LVDS_STATE" || rollback_failures=$((rollback_failures + 1))
    mzd_validate_target_common "$MZD_COMMON_TARGET" "$ENTRY_COMMON_STATE" || rollback_failures=$((rollback_failures + 1))
    # A key that was absent at entry may still be absent if its setter failed;
    # that is the factory state and equals the recorded entry value.
    [ "$(mzd_read_nvram_or_factory bus_bcm_speed_restriction 2>/dev/null)" = "$ENTRY_BUS_STATE" ] || rollback_failures=$((rollback_failures + 1))
    [ "$(mzd_read_nvram_or_factory lvds_speed_restriction 2>/dev/null)" = "$ENTRY_LVDS_STATE" ] || rollback_failures=$((rollback_failures + 1))
    if [ "$MZD_SM_MODIFIED" = 1 ]; then
        if [ -e "$MZD_SM_BACKUP_DIR" ]; then
            if ! mzd_stage_sm_conf restore_backup || ! mzd_publish_sm_conf; then
                rollback_failures=$((rollback_failures + 1))
            fi
        elif [ "$ENTRY_SM_HAS_TAG" = 1 ]; then
            if ! mzd_stage_sm_conf install || ! mzd_publish_sm_conf; then
                rollback_failures=$((rollback_failures + 1))
            fi
        else
            if ! mzd_stage_sm_conf uninstall || ! mzd_publish_sm_conf; then
                rollback_failures=$((rollback_failures + 1))
            fi
        fi
    fi
    if [ "$MZD_OEM_AA_SO_MODIFIED" = 1 ] && [ "$MZD_OEM_AA_HAD_SO" = 0 ]; then
        rm -f "$MZD_OEM_AA_TARGET" || rollback_failures=$((rollback_failures + 1))
    fi
    if [ "$MZD_SYSAPP_MODIFIED" = 1 ] && [ -e "$MZD_BACKUP_ROOT/system-app-js" ]; then
        mzd_restore_file_from_backup "$MZD_SYSAPP_TARGET" "$MZD_BACKUP_ROOT/system-app-js" systemApp.js /jci/gui/apps/system/js/systemApp.js || rollback_failures=$((rollback_failures + 1))
    fi
    if [ "$MZD_LIST2_MODIFIED" = 1 ] && [ -e "$MZD_BACKUP_ROOT/list2-ctrl-js" ]; then
        mzd_restore_file_from_backup "$MZD_LIST2_TARGET" "$MZD_BACKUP_ROOT/list2-ctrl-js" List2Ctrl.js /jci/gui/common/controls/List2/js/List2Ctrl.js || rollback_failures=$((rollback_failures + 1))
    fi
    if [ "$MZD_CAM_DICT_MODIFIED" = 1 ] && [ -e "$MZD_BACKUP_ROOT/backupparking" ]; then
        mzd_restore_file_from_backup "$MZD_CAM_DICT_TARGET" "$MZD_BACKUP_ROOT/backupparking" backupparkingAppDict_en_US.js /jci/gui/apps/backupparking/js/backupparkingAppDict_en_US.js || rollback_failures=$((rollback_failures + 1))
    fi
    if [ -n "${MZD_CAM_PNG_MODIFIED_FILES:-}" ]; then
        for _tt_png in $MZD_CAM_PNG_MODIFIED_FILES; do
            if mzd_cam_png_is_safe_name "$_tt_png" && [ -e "$MZD_BACKUP_ROOT/cam-safety-$_tt_png" ]; then
                mzd_restore_file_from_backup "$MZD_NATIVEGUI_IMAGES_DIR/$_tt_png" "$MZD_BACKUP_ROOT/cam-safety-$_tt_png" "$_tt_png" "/jci/nativegui/images/$_tt_png" || rollback_failures=$((rollback_failures + 1))
            fi
        done
    fi
    if [ "$MZD_BEEP_MODIFIED" = 1 ]; then
        if [ "$MZD_BEEP_TARGET_USED" = script ] && [ -e "$MZD_BACKUP_ROOT/ui-beeps-script" ]; then
            mzd_restore_file_from_backup "$MZD_BEEP_SCRIPT_TARGET" "$MZD_BACKUP_ROOT/ui-beeps-script" play_beep.sh /jci/scripts/play_beep.sh || rollback_failures=$((rollback_failures + 1))
        elif [ "$MZD_BEEP_TARGET_USED" = button ] && [ -e "$MZD_BACKUP_ROOT/ui-beeps-button" ]; then
            mzd_restore_file_from_backup "$MZD_BUTTON_CTRL_TARGET" "$MZD_BACKUP_ROOT/ui-beeps-button" ButtonCtrl.js /jci/gui/common/controls/Button/js/ButtonCtrl.js || rollback_failures=$((rollback_failures + 1))
        fi
    fi
    if [ "$MZD_TOUCH_MODIFIED" = 1 ] && [ -e "$MZD_BACKUP_ROOT/touch-ctrl-js" ]; then
        mzd_restore_file_from_backup "$MZD_TOUCH_CTRL_TARGET" "$MZD_BACKUP_ROOT/touch-ctrl-js" TouchCtrl.js /jci/gui/common/controls/Touch/js/TouchCtrl.js || rollback_failures=$((rollback_failures + 1))
    fi
    if [ "$MZD_METERS_MODIFIED" = 1 ] && [ "$MZD_METERS_HAD_BIN" = 0 ]; then
        rm -f "$MZD_METERS_TARGET" || rollback_failures=$((rollback_failures + 1))
    fi
    if [ -n "${MZD_BOOT_ANIM_MODIFIED_FILES:-}" ]; then
        for _tt_ivf in $MZD_BOOT_ANIM_MODIFIED_FILES; do
            if [ -e "$MZD_BACKUP_ROOT/boot-anim-$_tt_ivf" ]; then
                mzd_restore_file_from_backup "$MZD_RESOURCES_DIR/$_tt_ivf" "$MZD_BACKUP_ROOT/boot-anim-$_tt_ivf" "$_tt_ivf" "/jci/resources/$_tt_ivf" || rollback_failures=$((rollback_failures + 1))
            fi
        done
    fi
    if [ "$MZD_SM_WCP_MODIFIED" = 1 ] && [ -e "$MZD_BACKUP_ROOT/sm-wcp-conf" ]; then
        mzd_restore_file_from_backup "$MZD_SM_WCP_CONF" "$MZD_BACKUP_ROOT/sm-wcp-conf" sm_WCP.conf /jci/sm/sm_WCP.conf || rollback_failures=$((rollback_failures + 1))
    fi
    if [ "$MZD_GUI_CSS_MODIFIED" = 1 ]; then
        if [ "$MZD_GUI_CSS_TARGET_USED" = common ] && [ -e "$MZD_BACKUP_ROOT/gui-css-common" ]; then
            mzd_restore_file_from_backup "$MZD_GUI_CSS_TARGET" "$MZD_BACKUP_ROOT/gui-css-common" common.css /jci/gui/common/css/common.css || rollback_failures=$((rollback_failures + 1))
        elif [ "$MZD_GUI_CSS_TARGET_USED" = framework ] && [ -e "$MZD_BACKUP_ROOT/gui-css-framework" ]; then
            mzd_restore_file_from_backup "$MZD_GUI_FRAMEWORK_CSS_TARGET" "$MZD_BACKUP_ROOT/gui-css-framework" framework.css /jci/gui/framework/css/framework.css || rollback_failures=$((rollback_failures + 1))
        fi
    fi
    if [ "$MZD_FRAMEWORK_LOG_MODIFIED" = 1 ] && [ -e "$MZD_BACKUP_ROOT/gui-framework-js" ]; then
        mzd_restore_file_from_backup "$MZD_GUI_FRAMEWORK_JS_TARGET" "$MZD_BACKUP_ROOT/gui-framework-js" framework.js /jci/gui/framework/js/framework.js || rollback_failures=$((rollback_failures + 1))
    fi
    if [ "$MZD_LOG_SCRIPT_MODIFIED" = 1 ] && [ -e "$MZD_BACKUP_ROOT/jci-logger-script" ]; then
        mzd_restore_file_from_backup "$MZD_JCI_LOG_SCRIPT_TARGET" "$MZD_BACKUP_ROOT/jci-logger-script" start_logger.sh /jci/scripts/start_logger.sh || rollback_failures=$((rollback_failures + 1))
    fi
    MZD_TRANSACTION_ACTIVE=0
    if [ "$rollback_failures" -eq 0 ]; then
        mzd_log "rollback verified"
        return 0
    fi
    mzd_log "ERROR: rollback could not be completely verified"
    return 1
}

# Read one speed-restriction key for the entry state. Mazda's setters create
# these keys on first use, so a key that does not exist yet is the factory value.
read_entry_nvram() {
    local key="$1" value
    if value=$(mzd_read_nvram "$key"); then
        printf '%s\n' "$value"
        return 0
    fi
    if mzd_nvram_key_absent "$key"; then
        value=$(mzd_nvram_factory_value "$key") || return 1
        mzd_log "NVRAM key $key does not exist yet; Mazda's setter creates it. Using the factory value $value as the entry state"
        printf '%s\n' "$value"
        return 0
    fi
    if [ -e "$MZD_NVRAM_DIR/keys/$key" ] || [ -L "$MZD_NVRAM_DIR/keys/$key" ]; then
        mzd_log "ERROR: NVRAM key $key exists but did not read as enable or disable (got '$(tr -d '\r\n' < "$MZD_NVRAM_DIR/keys/$key" 2>/dev/null)'); nothing was changed"
    else
        mzd_log "ERROR: NVRAM key directory $MZD_NVRAM_DIR/keys is unavailable; nothing was changed"
    fi
    return 1
}

MZD_SM_MODIFIED=0
MZD_OEM_AA_SO_MODIFIED=0
ENTRY_SM_HAS_TAG=0
ENTRY_SM_HAS_SUITE=0
OEM_AA_ACTION=none
SM_SUITE_ACTION=none
MZD_SUITE_APPLIED=""
MZD_SUITE_SKIPPED=""
MZD_SYSAPP_MODIFIED=0
MZD_LIST2_MODIFIED=0
MZD_CAM_DICT_MODIFIED=0
MZD_BEEP_MODIFIED=0
MZD_BEEP_TARGET_USED=""
MZD_TOUCH_MODIFIED=0
MZD_METERS_MODIFIED=0
MZD_METERS_HAD_BIN=0
MZD_BOOT_ANIM_MODIFIED_FILES=""
MZD_CAM_PNG_MODIFIED_FILES=""
MZD_SM_WCP_MODIFIED=0
MZD_GUI_CSS_MODIFIED=0
MZD_GUI_CSS_TARGET_USED=""
MZD_FRAMEWORK_LOG_MODIFIED=0
MZD_LOG_SCRIPT_MODIFIED=0
METERS_ACTION=none
BOOT_ANIM_ACTION=none

PLAN_SM_WCP=0
PLAN_SYSAPP=0
PLAN_LIST2=0
PLAN_CAM_DICT=0
PLAN_CAM_PNG_FILES=""
PLAN_BEEP=none
PLAN_TOUCH=0
PLAN_GUI_CSS=none
PLAN_FRAMEWORK_LOG=0
PLAN_LOG_SCRIPT=0

suite_conf_rc=0
mzd_load_suite_conf "$REPO_DIR" || suite_conf_rc=$?
if [ "$suite_conf_rc" -eq 2 ]; then
    mzd_log "nothing was changed"
    return 1
fi

oem_aa_usb_rc=0
if [ "$MZD_CONF_OEM_AA_MOD" = 1 ]; then
    mzd_oem_aa_check_usb "$REPO_DIR" || oem_aa_usb_rc=$?
    if [ "$oem_aa_usb_rc" -eq 2 ]; then
        mzd_log "nothing was changed"
        return 1
    fi
else
    MZD_OEM_AA_USB_PRESENT=0
fi

meters_usb_rc=0
mzd_meters_check_usb "$REPO_DIR" || meters_usb_rc=$?
if [ "$meters_usb_rc" -eq 2 ]; then
    mzd_log "nothing was changed"
    return 1
fi

boot_anim_usb_rc=0
if [ "$MZD_MODE" = install ] && [ "$MZD_CONF_SKIP_BOOT_ANIM" = 1 ]; then
    mzd_boot_anim_check_usb "$REPO_DIR" || boot_anim_usb_rc=$?
    if [ "$boot_anim_usb_rc" -eq 2 ]; then
        mzd_log "nothing was changed"
        return 1
    elif [ "$boot_anim_usb_rc" -eq 0 ]; then
        BOOT_ANIM_ACTION=install
    else
        mzd_log "WARNING: SKIP_BOOT_ANIM=1 requested without verified boot-anim/*.ivf replacements on USB; refusing to delete or zero factory /jci/resources/*.ivf files"
        mzd_suite_note_skipped boot_anim_no_ivf
    fi
fi

if ! ENTRY_COMMON_STATE=$(mzd_common_state "$MZD_COMMON_TARGET"); then
    mzd_log "nothing was changed"
    return 1
fi
if ! mzd_record_common_attrs "$MZD_COMMON_TARGET"; then
    mzd_log "ERROR: could not read the mode and ownership of Common.js; nothing was changed"
    return 1
fi
mzd_log "Common.js is the exact $ENTRY_COMMON_STATE file with mode=$MZD_COMMON_MODE uid=$MZD_COMMON_UID gid=$MZD_COMMON_GID; replacements will keep these attributes"
ENTRY_BUS_STATE=$(read_entry_nvram bus_bcm_speed_restriction) || return 1
ENTRY_LVDS_STATE=$(read_entry_nvram lvds_speed_restriction) || return 1
if ! mzd_require_nvram_setters; then
    mzd_log "ERROR: required NVRAM setters are unavailable; nothing was changed"
    return 1
fi
if ! mzd_init_state; then
    mzd_log "ERROR: could not initialize TouchTune-private state"
    return 1
fi
if ! mzd_ensure_backup "$ENTRY_COMMON_STATE" "$ENTRY_BUS_STATE" "$ENTRY_LVDS_STATE"; then
    mzd_log "ERROR: a trustworthy TouchTune backup is unavailable; nothing was changed"
    return 1
fi

SM_INCLUDE_AA=0
SM_NEEDS_SUITE=0
case "$MZD_MODE" in
    install)
        if [ "$MZD_CONF_TOUCH_WHILE_MOVING" = 1 ]; then
            WANTED_COMMON_STATE=patched
            WANTED_BUS_STATE=disable
            WANTED_LVDS_STATE=disable
        else
            WANTED_COMMON_STATE=stock
            WANTED_BUS_STATE=$(mzd_backup_attr nvram_bus_bcm_speed_restriction) || return 1
            WANTED_LVDS_STATE=$(mzd_backup_attr nvram_lvds_speed_restriction) || return 1
        fi
        if [ "$MZD_OEM_AA_USB_PRESENT" = 1 ]; then
            if ! mzd_require_regular_file "$MZD_SM_CONF" || ! mzd_record_sm_attrs "$MZD_SM_CONF"; then
                mzd_log "ERROR: $MZD_SM_CONF is unavailable for oem-aa-mod pairing; nothing was changed"
                return 1
            fi
            mzd_sm_has_oem_aa "$MZD_SM_CONF" && ENTRY_SM_HAS_TAG=1
            [ -f "$MZD_OEM_AA_TARGET" ] && MZD_OEM_AA_HAD_SO=1
            if ! mzd_ensure_sm_backup; then
                mzd_log "ERROR: could not prepare a verified sm.conf backup; nothing was changed"
                return 1
            fi
            OEM_AA_ACTION=install
            SM_INCLUDE_AA=1
        fi
        if mzd_sm_suite_requested; then
            if mzd_require_regular_file "$MZD_SM_CONF" && mzd_record_sm_attrs "$MZD_SM_CONF"; then
                mzd_sm_has_oem_aa "$MZD_SM_CONF" && ENTRY_SM_HAS_TAG=1
                mzd_sm_has_suite_markers "$MZD_SM_CONF" && ENTRY_SM_HAS_SUITE=1
                if ! mzd_ensure_sm_backup; then
                    mzd_log "ERROR: could not prepare a verified sm.conf backup; nothing was changed"
                    return 1
                fi
                SM_SUITE_ACTION=install
                SM_NEEDS_SUITE=1
            else
                mzd_log "WARNING: $MZD_SM_CONF is unavailable; skipping service/boot tweaks"
                mzd_suite_note_skipped sm_conf_missing
            fi
        fi
        if [ "$MZD_METERS_USB_PRESENT" = 1 ]; then
            [ -f "$MZD_METERS_TARGET" ] && MZD_METERS_HAD_BIN=1
            METERS_ACTION=install
        fi
        ;;
    uninstall)
        WANTED_COMMON_STATE=stock
        WANTED_BUS_STATE=$(mzd_backup_attr nvram_bus_bcm_speed_restriction) || return 1
        WANTED_LVDS_STATE=$(mzd_backup_attr nvram_lvds_speed_restriction) || return 1
        if [ -f "$MZD_SM_CONF" ]; then
            mzd_sm_has_oem_aa "$MZD_SM_CONF" && ENTRY_SM_HAS_TAG=1
            mzd_sm_has_suite_markers "$MZD_SM_CONF" && ENTRY_SM_HAS_SUITE=1
        fi
        if [ "$ENTRY_SM_HAS_TAG" = 1 ] || [ "$ENTRY_SM_HAS_SUITE" = 1 ] || [ -e "$MZD_SM_BACKUP_DIR" ] || [ -f "$MZD_OEM_AA_TARGET" ]; then
            if [ -f "$MZD_SM_CONF" ]; then
                mzd_record_sm_attrs "$MZD_SM_CONF" || return 1
            fi
            OEM_AA_ACTION=uninstall
            if [ "$ENTRY_SM_HAS_SUITE" = 1 ] || [ -e "$MZD_SM_BACKUP_DIR" ]; then
                SM_SUITE_ACTION=uninstall
            fi
        fi
        if [ -f "$MZD_METERS_TARGET" ]; then
            METERS_ACTION=uninstall
        fi
        ;;
    *) return 1 ;;
esac

if ! mzd_prepare_mutation; then
    mzd_log "ERROR: could not prepare the CMU for a verified write"
    return 1
fi
# Build and flush the complete file before touching either NVRAM setting.
if [ "$ENTRY_COMMON_STATE" != "$WANTED_COMMON_STATE" ]; then
    if ! mzd_stage_common "$WANTED_COMMON_STATE"; then
        mzd_log "ERROR: could not prepare a complete Common.js replacement; managed state was not changed"
        return 1
    fi
fi
if [ "$OEM_AA_ACTION" = install ]; then
    if ! mzd_stage_oem_aa_so; then
        mzd_log "ERROR: could not stage oem-aa-mod shared library; managed state was not changed"
        return 1
    fi
fi
if [ "$SM_NEEDS_SUITE" = 1 ]; then
    if ! mzd_stage_sm_conf_suite "$SM_INCLUDE_AA"; then
        mzd_log "ERROR: could not stage updated sm.conf for suite tweaks; managed state was not changed"
        return 1
    fi
elif [ "$OEM_AA_ACTION" = install ]; then
    if ! mzd_stage_sm_conf install; then
        mzd_log "ERROR: could not stage updated sm.conf for oem-aa-mod; managed state was not changed"
        return 1
    fi
elif [ "$OEM_AA_ACTION" = uninstall ] || [ "$SM_SUITE_ACTION" = uninstall ]; then
    if [ "$ENTRY_SM_HAS_TAG" = 1 ] || [ "$ENTRY_SM_HAS_SUITE" = 1 ] || [ -e "$MZD_SM_BACKUP_DIR" ]; then
        if [ -f "$MZD_SM_CONF" ] && [ -e "$MZD_SM_BACKUP_DIR" ]; then
            mzd_stage_sm_conf restore_backup || return 1
        elif [ "$ENTRY_SM_HAS_TAG" = 1 ]; then
            mzd_stage_sm_conf uninstall || return 1
        fi
    fi
fi

# Stage optional meters companion binary before opening the transaction.
if [ "$METERS_ACTION" = install ]; then
    if ! mzd_stage_meters_bin; then
        mzd_log "ERROR: could not stage meters-app binary; managed state was not changed"
        return 1
    fi
fi

# Stage pattern-guarded suite file tweaks (install mode only; uninstall restores backups).
if [ "$MZD_MODE" = install ]; then
    # 1. systemApp.js (skip disclaimer timer 3500 -> 100 ms / reliability restart delay)
    if [ "$MZD_CONF_SKIP_DISCLAIMER" = 1 ] || [ "$MZD_CONF_RELIABILITY_PATCHES" = 1 ]; then
        if mzd_require_regular_file "$MZD_SYSAPP_TARGET"; then
            if mzd_ensure_file_backup "$MZD_SYSAPP_TARGET" "$MZD_BACKUP_ROOT/system-app-js" systemApp.js /jci/gui/apps/system/js/systemApp.js; then
                _tt_cand="$(dirname "$MZD_SYSAPP_TARGET")/.systemApp.js.touchtune.new"
                mzd_remove_stage_file "$_tt_cand" || return 1
                MZD_SYSAPP_STAGE="$_tt_cand"
                _tt_rc=0
                mzd_transform_sysapp "$MZD_BACKUP_ROOT/system-app-js/systemApp.js" "$_tt_cand" \
                    "$MZD_CONF_SKIP_DISCLAIMER" "$MZD_CONF_RELIABILITY_PATCHES" || _tt_rc=$?
                if [ "$_tt_rc" -eq 0 ]; then
                    PLAN_SYSAPP=1
                else
                    mzd_remove_stage_file "$_tt_cand" || true
                    MZD_SYSAPP_STAGE=
                    mzd_log "WARNING: systemApp.js pattern not matched on this unit (rc=$_tt_rc); skipping safely"
                    mzd_suite_note_skipped systemApp_pattern
                fi
            else
                return 1
            fi
        else
            mzd_log "WARNING: $MZD_SYSAPP_TARGET not found; skipping disclaimer/reliability tweaks"
            mzd_suite_note_skipped systemApp_missing
        fi
    fi

    # 2. List2Ctrl.js (fast list scrolling & wrap-around loop)
    if [ "$MZD_CONF_FAST_LIST_LOOP" = 1 ]; then
        if mzd_require_regular_file "$MZD_LIST2_TARGET"; then
            if mzd_ensure_file_backup "$MZD_LIST2_TARGET" "$MZD_BACKUP_ROOT/list2-ctrl-js" List2Ctrl.js /jci/gui/common/controls/List2/js/List2Ctrl.js; then
                _tt_cand="$(dirname "$MZD_LIST2_TARGET")/.List2Ctrl.js.touchtune.new"
                mzd_remove_stage_file "$_tt_cand" || return 1
                MZD_LIST2_STAGE="$_tt_cand"
                _tt_rc=0
                mzd_transform_list2 "$MZD_BACKUP_ROOT/list2-ctrl-js/List2Ctrl.js" "$_tt_cand" || _tt_rc=$?
                if [ "$_tt_rc" -eq 0 ]; then
                    PLAN_LIST2=1
                else
                    mzd_remove_stage_file "$_tt_cand" || true
                    MZD_LIST2_STAGE=
                    mzd_log "WARNING: List2Ctrl.js pattern not matched (rc=$_tt_rc); skipping safely"
                    mzd_suite_note_skipped list2_pattern
                fi
            else
                return 1
            fi
        else
            mzd_log "WARNING: $MZD_LIST2_TARGET not found; skipping fast list loop tweak"
            mzd_suite_note_skipped list2_missing
        fi
    fi

    # 3. Backup camera safety alert: nativegui SafetyText_*.png overlays + JS dict fallback
    if [ "$MZD_CONF_REMOVE_CAMERA_WARNING" = 1 ]; then
        _tt_cam_found=0
        if mzd_require_real_dir "$MZD_NATIVEGUI_IMAGES_DIR"; then
            for _tt_png_path in "$MZD_NATIVEGUI_IMAGES_DIR"/SafetyText_*.png; do
                [ -e "$_tt_png_path" ] || [ -L "$_tt_png_path" ] || continue
                _tt_png="${_tt_png_path##*/}"
                if ! mzd_cam_png_is_safe_name "$_tt_png"; then
                    mzd_log "WARNING: skipping unsafe SafetyText filename: $_tt_png"
                    continue
                fi
                if ! mzd_is_png_file "$_tt_png_path"; then
                    mzd_log "WARNING: $_tt_png_path is not a valid regular PNG file; skipping safely"
                    mzd_suite_note_skipped "camera_png_${_tt_png}_invalid"
                    continue
                fi
                _tt_cam_found=1
                if [ -n "$PLAN_CAM_PNG_FILES" ]; then
                    PLAN_CAM_PNG_FILES="$PLAN_CAM_PNG_FILES $_tt_png"
                else
                    PLAN_CAM_PNG_FILES="$_tt_png"
                fi
            done
        fi
        if mzd_require_regular_file "$MZD_CAM_DICT_TARGET"; then
            _tt_cam_found=1
            if mzd_ensure_file_backup "$MZD_CAM_DICT_TARGET" "$MZD_BACKUP_ROOT/backupparking" backupparkingAppDict_en_US.js /jci/gui/apps/backupparking/js/backupparkingAppDict_en_US.js; then
                _tt_cand="$(dirname "$MZD_CAM_DICT_TARGET")/.backupparkingAppDict_en_US.js.touchtune.new"
                mzd_remove_stage_file "$_tt_cand" || return 1
                MZD_CAM_DICT_STAGE="$_tt_cand"
                _tt_rc=0
                mzd_transform_cam_dict "$MZD_BACKUP_ROOT/backupparking/backupparkingAppDict_en_US.js" "$_tt_cand" || _tt_rc=$?
                if [ "$_tt_rc" -eq 0 ]; then
                    PLAN_CAM_DICT=1
                else
                    mzd_remove_stage_file "$_tt_cand" || true
                    MZD_CAM_DICT_STAGE=
                    mzd_log "WARNING: backupparking warning text not matched (rc=$_tt_rc); skipping safely"
                    mzd_suite_note_skipped camera_warning_pattern
                fi
            else
                return 1
            fi
        fi
        if [ "$_tt_cam_found" -eq 0 ]; then
            mzd_log "WARNING: neither SafetyText_*.png nor $MZD_CAM_DICT_TARGET found; skipping reverse-camera warning removal"
            mzd_suite_note_skipped camera_warning_missing
        fi
    fi

    # 4. Mute menu/UI beeps (play_beep.sh preferred, ButtonCtrl.js fallback; vehicle safety chimes untouched)
    if [ "$MZD_CONF_DISABLE_MENU_BEEPS" = 1 ]; then
        if mzd_require_regular_file "$MZD_BEEP_SCRIPT_TARGET"; then
            if mzd_ensure_file_backup "$MZD_BEEP_SCRIPT_TARGET" "$MZD_BACKUP_ROOT/ui-beeps-script" play_beep.sh /jci/scripts/play_beep.sh; then
                _tt_cand="$(dirname "$MZD_BEEP_SCRIPT_TARGET")/.play_beep.sh.touchtune.new"
                mzd_remove_stage_file "$_tt_cand" || return 1
                MZD_BEEP_STAGE="$_tt_cand"
                _tt_rc=0
                mzd_transform_beep_script "$MZD_BACKUP_ROOT/ui-beeps-script/play_beep.sh" "$_tt_cand" || _tt_rc=$?
                if [ "$_tt_rc" -eq 0 ]; then
                    PLAN_BEEP=script
                else
                    mzd_remove_stage_file "$_tt_cand" || true
                    MZD_BEEP_STAGE=
                    mzd_log "WARNING: play_beep.sh shebang missing; skipping safely"
                    mzd_suite_note_skipped menu_beeps_pattern
                fi
            else
                return 1
            fi
        elif mzd_require_regular_file "$MZD_BUTTON_CTRL_TARGET"; then
            if mzd_ensure_file_backup "$MZD_BUTTON_CTRL_TARGET" "$MZD_BACKUP_ROOT/ui-beeps-button" ButtonCtrl.js /jci/gui/common/controls/Button/js/ButtonCtrl.js; then
                _tt_cand="$(dirname "$MZD_BUTTON_CTRL_TARGET")/.ButtonCtrl.js.touchtune.new"
                mzd_remove_stage_file "$_tt_cand" || return 1
                MZD_BEEP_STAGE="$_tt_cand"
                _tt_rc=0
                mzd_transform_button_ctrl "$MZD_BACKUP_ROOT/ui-beeps-button/ButtonCtrl.js" "$_tt_cand" || _tt_rc=$?
                if [ "$_tt_rc" -eq 0 ]; then
                    PLAN_BEEP=button
                else
                    mzd_remove_stage_file "$_tt_cand" || true
                    MZD_BEEP_STAGE=
                    mzd_log "WARNING: ButtonCtrl.js beep pattern not matched; skipping safely"
                    mzd_suite_note_skipped menu_beeps_pattern
                fi
            else
                return 1
            fi
        else
            mzd_log "WARNING: no supported UI beep target found; skipping menu beep mute"
            mzd_suite_note_skipped menu_beeps_missing
        fi
    fi

    # 5. Ghost-touch lock (TouchCtrl.js when TOUCH_WHILE_MOVING=0)
    if [ "$MZD_CONF_GHOST_TOUCH_LOCK" = 1 ]; then
        if mzd_require_regular_file "$MZD_TOUCH_CTRL_TARGET"; then
            if mzd_ensure_file_backup "$MZD_TOUCH_CTRL_TARGET" "$MZD_BACKUP_ROOT/touch-ctrl-js" TouchCtrl.js /jci/gui/common/controls/Touch/js/TouchCtrl.js; then
                _tt_cand="$(dirname "$MZD_TOUCH_CTRL_TARGET")/.TouchCtrl.js.touchtune.new"
                mzd_remove_stage_file "$_tt_cand" || return 1
                MZD_TOUCH_STAGE="$_tt_cand"
                _tt_rc=0
                mzd_transform_touch_ctrl "$MZD_BACKUP_ROOT/touch-ctrl-js/TouchCtrl.js" "$_tt_cand" || _tt_rc=$?
                if [ "$_tt_rc" -eq 0 ]; then
                    PLAN_TOUCH=1
                else
                    mzd_remove_stage_file "$_tt_cand" || true
                    MZD_TOUCH_STAGE=
                    mzd_log "WARNING: TouchCtrl.js touchEnabled pattern not matched; skipping safely"
                    mzd_suite_note_skipped ghost_touch_pattern
                fi
            else
                return 1
            fi
        else
            mzd_log "WARNING: $MZD_TOUCH_CTRL_TARGET not found; skipping ghost-touch lock"
            mzd_suite_note_skipped ghost_touch_missing
        fi
    fi

    # 6. sm_WCP.conf service pruning parity (wireless CarPlay units)
    if mzd_sm_suite_requested && mzd_require_regular_file "$MZD_SM_WCP_CONF"; then
        if mzd_ensure_file_backup "$MZD_SM_WCP_CONF" "$MZD_BACKUP_ROOT/sm-wcp-conf" sm_WCP.conf /jci/sm/sm_WCP.conf; then
            _tt_cand="$(dirname "$MZD_SM_WCP_CONF")/.sm_WCP.conf.touchtune.new"
            mzd_remove_stage_file "$_tt_cand" || return 1
            MZD_SM_WCP_STAGE="$_tt_cand"
            _tt_rc=0
            mzd_transform_sm_conf_suite "$MZD_BACKUP_ROOT/sm-wcp-conf/sm_WCP.conf" "$_tt_cand" 0 || _tt_rc=$?
            if [ "$_tt_rc" -eq 0 ]; then
                PLAN_SM_WCP=1
            else
                mzd_remove_stage_file "$_tt_cand" || true
                MZD_SM_WCP_STAGE=
                mzd_log "WARNING: could not safely transform sm_WCP.conf (rc=$_tt_rc); skipping safely"
                mzd_suite_note_skipped sm_wcp_pattern
            fi
        else
            return 1
        fi
    fi

    # 7. Disable CSS menu transitions (zero durations so transitionend callbacks keep firing)
    if [ "$MZD_CONF_DISABLE_UI_TRANSITIONS" = 1 ]; then
        if mzd_require_regular_file "$MZD_GUI_CSS_TARGET"; then
            if mzd_ensure_file_backup "$MZD_GUI_CSS_TARGET" "$MZD_BACKUP_ROOT/gui-css-common" common.css /jci/gui/common/css/common.css; then
                _tt_cand="$(dirname "$MZD_GUI_CSS_TARGET")/.common.css.touchtune.new"
                mzd_remove_stage_file "$_tt_cand" || return 1
                MZD_GUI_CSS_STAGE="$_tt_cand"
                if mzd_transform_gui_css "$MZD_BACKUP_ROOT/gui-css-common/common.css" "$_tt_cand"; then
                    PLAN_GUI_CSS=common
                else
                    mzd_remove_stage_file "$_tt_cand" || true
                    MZD_GUI_CSS_STAGE=
                    mzd_suite_note_skipped ui_transitions_error
                fi
            else
                return 1
            fi
        elif mzd_require_regular_file "$MZD_GUI_FRAMEWORK_CSS_TARGET"; then
            if mzd_ensure_file_backup "$MZD_GUI_FRAMEWORK_CSS_TARGET" "$MZD_BACKUP_ROOT/gui-css-framework" framework.css /jci/gui/framework/css/framework.css; then
                _tt_cand="$(dirname "$MZD_GUI_FRAMEWORK_CSS_TARGET")/.framework.css.touchtune.new"
                mzd_remove_stage_file "$_tt_cand" || return 1
                MZD_GUI_CSS_STAGE="$_tt_cand"
                if mzd_transform_gui_css "$MZD_BACKUP_ROOT/gui-css-framework/framework.css" "$_tt_cand"; then
                    PLAN_GUI_CSS=framework
                else
                    mzd_remove_stage_file "$_tt_cand" || true
                    MZD_GUI_CSS_STAGE=
                    mzd_suite_note_skipped ui_transitions_error
                fi
            else
                return 1
            fi
        else
            mzd_log "WARNING: neither common.css nor framework.css found; skipping CSS transition tweak"
            mzd_suite_note_skipped ui_transitions_missing
        fi
    fi

    # 8. Clamp verbose runtime logging to error-only levels (GUI framework JS + JCI logger script)
    if [ "$MZD_CONF_DISABLE_VERBOSE_LOGS" = 1 ]; then
        _tt_log_found=0
        if mzd_require_regular_file "$MZD_GUI_FRAMEWORK_JS_TARGET"; then
            _tt_log_found=1
            if mzd_ensure_file_backup "$MZD_GUI_FRAMEWORK_JS_TARGET" "$MZD_BACKUP_ROOT/gui-framework-js" framework.js /jci/gui/framework/js/framework.js; then
                _tt_cand="$(dirname "$MZD_GUI_FRAMEWORK_JS_TARGET")/.framework.js.touchtune.new"
                mzd_remove_stage_file "$_tt_cand" || return 1
                MZD_FRAMEWORK_LOG_STAGE="$_tt_cand"
                _tt_rc=0
                mzd_transform_framework_log "$MZD_BACKUP_ROOT/gui-framework-js/framework.js" "$_tt_cand" || _tt_rc=$?
                if [ "$_tt_rc" -eq 0 ]; then
                    PLAN_FRAMEWORK_LOG=1
                else
                    mzd_remove_stage_file "$_tt_cand" || true
                    MZD_FRAMEWORK_LOG_STAGE=
                    mzd_log "WARNING: framework.js logging pattern not matched (rc=$_tt_rc); skipping safely"
                    mzd_suite_note_skipped verbose_logs_fw_pattern
                fi
            else
                return 1
            fi
        fi
        if mzd_require_regular_file "$MZD_JCI_LOG_SCRIPT_TARGET"; then
            _tt_log_found=1
            if mzd_ensure_file_backup "$MZD_JCI_LOG_SCRIPT_TARGET" "$MZD_BACKUP_ROOT/jci-logger-script" start_logger.sh /jci/scripts/start_logger.sh; then
                _tt_cand="$(dirname "$MZD_JCI_LOG_SCRIPT_TARGET")/.start_logger.sh.touchtune.new"
                mzd_remove_stage_file "$_tt_cand" || return 1
                MZD_LOG_SCRIPT_STAGE="$_tt_cand"
                _tt_rc=0
                mzd_transform_log_script "$MZD_BACKUP_ROOT/jci-logger-script/start_logger.sh" "$_tt_cand" || _tt_rc=$?
                if [ "$_tt_rc" -eq 0 ]; then
                    PLAN_LOG_SCRIPT=1
                else
                    mzd_remove_stage_file "$_tt_cand" || true
                    MZD_LOG_SCRIPT_STAGE=
                    mzd_log "WARNING: start_logger.sh verbosity pattern not matched (rc=$_tt_rc); skipping safely"
                    mzd_suite_note_skipped verbose_logs_script_pattern
                fi
            else
                return 1
            fi
        fi
        if [ "$_tt_log_found" -eq 0 ]; then
            mzd_log "WARNING: neither framework.js nor start_logger.sh found; skipping verbose runtime logging tweak"
            mzd_suite_note_skipped verbose_logs_missing
        fi
    fi
fi

# Revalidate the entry state immediately before the first managed write.
if ! mzd_validate_target_common "$MZD_COMMON_TARGET" "$ENTRY_COMMON_STATE" || \
    [ "$(mzd_read_nvram_or_factory bus_bcm_speed_restriction 2>/dev/null)" != "$ENTRY_BUS_STATE" ] || \
    [ "$(mzd_read_nvram_or_factory lvds_speed_restriction 2>/dev/null)" != "$ENTRY_LVDS_STATE" ]; then
    mzd_log "ERROR: Common.js or the NVRAM keys changed during preflight; refusing to continue. Common.js now: $(mzd_describe_common "$MZD_COMMON_TARGET")"
    return 1
fi

MZD_TRANSACTION_ACTIVE=1
transaction_failed=0
if ! mzd_set_touch_nvram "$WANTED_BUS_STATE" "$WANTED_LVDS_STATE"; then
    transaction_failed=1
fi
if [ "$transaction_failed" -eq 0 ] && [ "$ENTRY_COMMON_STATE" != "$WANTED_COMMON_STATE" ]; then
    mzd_publish_common "$WANTED_COMMON_STATE" || transaction_failed=1
fi
if [ "$transaction_failed" -eq 0 ] && [ "$OEM_AA_ACTION" = install ]; then
    if mzd_publish_oem_aa_so; then
        MZD_OEM_AA_SO_MODIFIED=1
    else
        transaction_failed=1
    fi
fi
if [ "$transaction_failed" -eq 0 ] && [ -n "$MZD_SM_STAGE" ]; then
    if mzd_publish_sm_conf; then
        MZD_SM_MODIFIED=1
        [ "$SM_NEEDS_SUITE" = 1 ] && mzd_suite_note_applied sm_conf_suite
    else
        transaction_failed=1
    fi
    if [ "$transaction_failed" -eq 0 ] && [ "$OEM_AA_ACTION" = install ]; then
        mzd_sm_has_oem_aa "$MZD_SM_CONF" || transaction_failed=1
    elif [ "$transaction_failed" -eq 0 ] && [ "$OEM_AA_ACTION" = uninstall ]; then
        if mzd_sm_has_oem_aa "$MZD_SM_CONF" || mzd_sm_has_suite_markers "$MZD_SM_CONF"; then
            transaction_failed=1
        fi
    fi
fi
if [ "$transaction_failed" -eq 0 ] && [ "$OEM_AA_ACTION" = uninstall ] && [ -f "$MZD_OEM_AA_TARGET" ]; then
    rm -f "$MZD_OEM_AA_TARGET" || transaction_failed=1
    mzd_log "removed oem-aa-mod shim $MZD_OEM_AA_TARGET"
fi
if [ "$transaction_failed" -eq 0 ] && [ "$METERS_ACTION" = install ]; then
    if mzd_publish_meters_bin; then
        MZD_METERS_MODIFIED=1
        mzd_suite_note_applied meters_app
    else
        transaction_failed=1
    fi
elif [ "$transaction_failed" -eq 0 ] && [ "$METERS_ACTION" = uninstall ] && [ -f "$MZD_METERS_TARGET" ]; then
    rm -f "$MZD_METERS_TARGET" || transaction_failed=1
    mzd_log "removed meters-app binary $MZD_METERS_TARGET"
fi

# Publish or restore suite JS/script files inside the transaction.
if [ "$transaction_failed" -eq 0 ] && [ "$MZD_MODE" = install ]; then
    if [ "$PLAN_SYSAPP" = 1 ]; then
        if mzd_publish_transformed_file "$MZD_SYSAPP_TARGET" "$MZD_BACKUP_ROOT/system-app-js" systemApp.js /jci/gui/apps/system/js/systemApp.js "$MZD_SYSAPP_STAGE"; then
            MZD_SYSAPP_STAGE=
            MZD_SYSAPP_MODIFIED=1
            mzd_suite_note_applied systemApp
            mzd_log "published updated $MZD_SYSAPP_TARGET"
        else
            transaction_failed=1
        fi
    fi
    if [ "$transaction_failed" -eq 0 ] && [ "$PLAN_LIST2" = 1 ]; then
        if mzd_publish_transformed_file "$MZD_LIST2_TARGET" "$MZD_BACKUP_ROOT/list2-ctrl-js" List2Ctrl.js /jci/gui/common/controls/List2/js/List2Ctrl.js "$MZD_LIST2_STAGE"; then
            MZD_LIST2_STAGE=
            MZD_LIST2_MODIFIED=1
            mzd_suite_note_applied list2
            mzd_log "published updated $MZD_LIST2_TARGET"
        else
            transaction_failed=1
        fi
    fi
    if [ "$transaction_failed" -eq 0 ] && [ "$PLAN_CAM_DICT" = 1 ]; then
        if mzd_publish_transformed_file "$MZD_CAM_DICT_TARGET" "$MZD_BACKUP_ROOT/backupparking" backupparkingAppDict_en_US.js /jci/gui/apps/backupparking/js/backupparkingAppDict_en_US.js "$MZD_CAM_DICT_STAGE"; then
            MZD_CAM_DICT_STAGE=
            MZD_CAM_DICT_MODIFIED=1
            mzd_suite_note_applied camera_warning
            mzd_log "published updated $MZD_CAM_DICT_TARGET"
        else
            transaction_failed=1
        fi
    fi
    if [ "$transaction_failed" -eq 0 ] && [ -n "$PLAN_CAM_PNG_FILES" ]; then
        for _tt_png in $PLAN_CAM_PNG_FILES; do
            _tt_dst="$MZD_NATIVEGUI_IMAGES_DIR/$_tt_png"
            _tt_bak="$MZD_BACKUP_ROOT/cam-safety-$_tt_png"
            if ! mzd_ensure_file_backup "$_tt_dst" "$_tt_bak" "$_tt_png" "/jci/nativegui/images/$_tt_png"; then
                transaction_failed=1
                break
            fi
            _tt_cand="$MZD_NATIVEGUI_IMAGES_DIR/.${_tt_png}.touchtune.new"
            mzd_remove_stage_file "$_tt_cand" || { transaction_failed=1; break; }
            MZD_CAM_PNG_STAGE="$_tt_cand"
            if mzd_write_transparent_png "$_tt_cand" && mzd_publish_transformed_file "$_tt_dst" "$_tt_bak" "$_tt_png" "/jci/nativegui/images/$_tt_png" "$_tt_cand"; then
                MZD_CAM_PNG_STAGE=
                if [ -n "$MZD_CAM_PNG_MODIFIED_FILES" ]; then
                    MZD_CAM_PNG_MODIFIED_FILES="$MZD_CAM_PNG_MODIFIED_FILES $_tt_png"
                else
                    MZD_CAM_PNG_MODIFIED_FILES="$_tt_png"
                fi
                if ! mzd_is_png_file "$_tt_dst" || [ "$(mzd_bytes "$_tt_dst")" != "68" ]; then
                    mzd_log "ERROR: published transparent PNG failed readback verification: $_tt_dst"
                    transaction_failed=1
                    break
                fi
                mzd_suite_note_applied "camera_png_${_tt_png}"
                mzd_log "replaced backup camera safety overlay with transparent PNG: $_tt_dst"
            else
                transaction_failed=1
                break
            fi
        done
    fi
    if [ "$transaction_failed" -eq 0 ] && [ "$PLAN_BEEP" = script ]; then
        if mzd_publish_transformed_file "$MZD_BEEP_SCRIPT_TARGET" "$MZD_BACKUP_ROOT/ui-beeps-script" play_beep.sh /jci/scripts/play_beep.sh "$MZD_BEEP_STAGE"; then
            MZD_BEEP_STAGE=
            MZD_BEEP_MODIFIED=1
            MZD_BEEP_TARGET_USED=script
            mzd_suite_note_applied menu_beeps_script
            mzd_log "published updated $MZD_BEEP_SCRIPT_TARGET"
        else
            transaction_failed=1
        fi
    elif [ "$transaction_failed" -eq 0 ] && [ "$PLAN_BEEP" = button ]; then
        if mzd_publish_transformed_file "$MZD_BUTTON_CTRL_TARGET" "$MZD_BACKUP_ROOT/ui-beeps-button" ButtonCtrl.js /jci/gui/common/controls/Button/js/ButtonCtrl.js "$MZD_BEEP_STAGE"; then
            MZD_BEEP_STAGE=
            MZD_BEEP_MODIFIED=1
            MZD_BEEP_TARGET_USED=button
            mzd_suite_note_applied menu_beeps_button
            mzd_log "published updated $MZD_BUTTON_CTRL_TARGET"
        else
            transaction_failed=1
        fi
    fi
    if [ "$transaction_failed" -eq 0 ] && [ "$PLAN_TOUCH" = 1 ]; then
        if mzd_publish_transformed_file "$MZD_TOUCH_CTRL_TARGET" "$MZD_BACKUP_ROOT/touch-ctrl-js" TouchCtrl.js /jci/gui/common/controls/Touch/js/TouchCtrl.js "$MZD_TOUCH_STAGE"; then
            MZD_TOUCH_STAGE=
            MZD_TOUCH_MODIFIED=1
            mzd_suite_note_applied ghost_touch_lock
            mzd_log "published updated $MZD_TOUCH_CTRL_TARGET"
        else
            transaction_failed=1
        fi
    fi
    if [ "$transaction_failed" -eq 0 ] && [ "$BOOT_ANIM_ACTION" = install ] && [ -n "$MZD_BOOT_ANIM_USB_FILES" ]; then
        for _tt_ivf in $MZD_BOOT_ANIM_USB_FILES; do
            _tt_src="$REPO_DIR/boot-anim/$_tt_ivf"
            _tt_dst="$MZD_RESOURCES_DIR/$_tt_ivf"
            _tt_bak="$MZD_BACKUP_ROOT/boot-anim-$_tt_ivf"
            if ! mzd_require_regular_file "$_tt_dst"; then
                mzd_log "WARNING: $_tt_dst not found; skipping $_tt_ivf"
                mzd_suite_note_skipped "boot_anim_${_tt_ivf}"
                continue
            fi
            if ! mzd_ensure_file_backup "$_tt_dst" "$_tt_bak" "$_tt_ivf" "/jci/resources/$_tt_ivf"; then
                transaction_failed=1
                break
            fi
            _tt_cand="$MZD_RESOURCES_DIR/.${_tt_ivf}.touchtune.new"
            mzd_remove_stage_file "$_tt_cand" || { transaction_failed=1; break; }
            MZD_BOOT_ANIM_STAGE="$_tt_cand"
            if cp "$_tt_src" "$_tt_cand" && mzd_publish_transformed_file "$_tt_dst" "$_tt_bak" "$_tt_ivf" "/jci/resources/$_tt_ivf" "$_tt_cand"; then
                MZD_BOOT_ANIM_STAGE=
                if [ -n "$MZD_BOOT_ANIM_MODIFIED_FILES" ]; then
                    MZD_BOOT_ANIM_MODIFIED_FILES="$MZD_BOOT_ANIM_MODIFIED_FILES $_tt_ivf"
                else
                    MZD_BOOT_ANIM_MODIFIED_FILES="$_tt_ivf"
                fi
                mzd_suite_note_applied "boot_anim_${_tt_ivf}"
                mzd_log "published verified replacement IVF: $_tt_dst"
            else
                transaction_failed=1
                break
            fi
        done
    fi
    if [ "$transaction_failed" -eq 0 ] && [ "$PLAN_SM_WCP" = 1 ]; then
        if mzd_publish_transformed_file "$MZD_SM_WCP_CONF" "$MZD_BACKUP_ROOT/sm-wcp-conf" sm_WCP.conf /jci/sm/sm_WCP.conf "$MZD_SM_WCP_STAGE"; then
            MZD_SM_WCP_STAGE=
            MZD_SM_WCP_MODIFIED=1
            mzd_suite_note_applied sm_wcp_conf_suite
            mzd_log "published updated $MZD_SM_WCP_CONF"
        else
            transaction_failed=1
        fi
    fi
    if [ "$transaction_failed" -eq 0 ] && [ "$PLAN_GUI_CSS" = common ]; then
        if mzd_publish_transformed_file "$MZD_GUI_CSS_TARGET" "$MZD_BACKUP_ROOT/gui-css-common" common.css /jci/gui/common/css/common.css "$MZD_GUI_CSS_STAGE"; then
            MZD_GUI_CSS_STAGE=
            MZD_GUI_CSS_MODIFIED=1
            MZD_GUI_CSS_TARGET_USED=common
            mzd_suite_note_applied ui_transitions_common_css
            mzd_log "published updated $MZD_GUI_CSS_TARGET"
        else
            transaction_failed=1
        fi
    elif [ "$transaction_failed" -eq 0 ] && [ "$PLAN_GUI_CSS" = framework ]; then
        if mzd_publish_transformed_file "$MZD_GUI_FRAMEWORK_CSS_TARGET" "$MZD_BACKUP_ROOT/gui-css-framework" framework.css /jci/gui/framework/css/framework.css "$MZD_GUI_CSS_STAGE"; then
            MZD_GUI_CSS_STAGE=
            MZD_GUI_CSS_MODIFIED=1
            MZD_GUI_CSS_TARGET_USED=framework
            mzd_suite_note_applied ui_transitions_framework_css
            mzd_log "published updated $MZD_GUI_FRAMEWORK_CSS_TARGET"
        else
            transaction_failed=1
        fi
    fi
    if [ "$transaction_failed" -eq 0 ] && [ "$PLAN_FRAMEWORK_LOG" = 1 ]; then
        if mzd_publish_transformed_file "$MZD_GUI_FRAMEWORK_JS_TARGET" "$MZD_BACKUP_ROOT/gui-framework-js" framework.js /jci/gui/framework/js/framework.js "$MZD_FRAMEWORK_LOG_STAGE"; then
            MZD_FRAMEWORK_LOG_STAGE=
            MZD_FRAMEWORK_LOG_MODIFIED=1
            mzd_suite_note_applied verbose_logs_framework
            mzd_log "published updated $MZD_GUI_FRAMEWORK_JS_TARGET"
        else
            transaction_failed=1
        fi
    fi
    if [ "$transaction_failed" -eq 0 ] && [ "$PLAN_LOG_SCRIPT" = 1 ]; then
        if mzd_publish_transformed_file "$MZD_JCI_LOG_SCRIPT_TARGET" "$MZD_BACKUP_ROOT/jci-logger-script" start_logger.sh /jci/scripts/start_logger.sh "$MZD_LOG_SCRIPT_STAGE"; then
            MZD_LOG_SCRIPT_STAGE=
            MZD_LOG_SCRIPT_MODIFIED=1
            mzd_suite_note_applied verbose_logs_script
            mzd_log "published updated $MZD_JCI_LOG_SCRIPT_TARGET"
        else
            transaction_failed=1
        fi
    fi
elif [ "$transaction_failed" -eq 0 ] && [ "$MZD_MODE" = uninstall ]; then
    if [ -e "$MZD_BACKUP_ROOT/system-app-js" ] && [ -f "$MZD_SYSAPP_TARGET" ]; then
        mzd_restore_file_from_backup "$MZD_SYSAPP_TARGET" "$MZD_BACKUP_ROOT/system-app-js" systemApp.js /jci/gui/apps/system/js/systemApp.js || transaction_failed=1
    fi
    if [ "$transaction_failed" -eq 0 ] && [ -e "$MZD_BACKUP_ROOT/list2-ctrl-js" ] && [ -f "$MZD_LIST2_TARGET" ]; then
        mzd_restore_file_from_backup "$MZD_LIST2_TARGET" "$MZD_BACKUP_ROOT/list2-ctrl-js" List2Ctrl.js /jci/gui/common/controls/List2/js/List2Ctrl.js || transaction_failed=1
    fi
    if [ "$transaction_failed" -eq 0 ] && [ -e "$MZD_BACKUP_ROOT/backupparking" ] && [ -f "$MZD_CAM_DICT_TARGET" ]; then
        mzd_restore_file_from_backup "$MZD_CAM_DICT_TARGET" "$MZD_BACKUP_ROOT/backupparking" backupparkingAppDict_en_US.js /jci/gui/apps/backupparking/js/backupparkingAppDict_en_US.js || transaction_failed=1
    fi
    for _tt_bak in "$MZD_BACKUP_ROOT"/cam-safety-*; do
        [ "$transaction_failed" -eq 0 ] || break
        [ -e "$_tt_bak" ] || [ -L "$_tt_bak" ] || continue
        mzd_require_real_dir "$_tt_bak" || { transaction_failed=1; break; }
        _tt_png="${_tt_bak##*/cam-safety-}"
        mzd_cam_png_is_safe_name "$_tt_png" || continue
        if [ -f "$MZD_NATIVEGUI_IMAGES_DIR/$_tt_png" ]; then
            mzd_restore_file_from_backup "$MZD_NATIVEGUI_IMAGES_DIR/$_tt_png" "$_tt_bak" "$_tt_png" "/jci/nativegui/images/$_tt_png" || transaction_failed=1
        fi
    done
    if [ "$transaction_failed" -eq 0 ] && [ -e "$MZD_BACKUP_ROOT/ui-beeps-script" ] && [ -f "$MZD_BEEP_SCRIPT_TARGET" ]; then
        mzd_restore_file_from_backup "$MZD_BEEP_SCRIPT_TARGET" "$MZD_BACKUP_ROOT/ui-beeps-script" play_beep.sh /jci/scripts/play_beep.sh || transaction_failed=1
    fi
    if [ "$transaction_failed" -eq 0 ] && [ -e "$MZD_BACKUP_ROOT/ui-beeps-button" ] && [ -f "$MZD_BUTTON_CTRL_TARGET" ]; then
        mzd_restore_file_from_backup "$MZD_BUTTON_CTRL_TARGET" "$MZD_BACKUP_ROOT/ui-beeps-button" ButtonCtrl.js /jci/gui/common/controls/Button/js/ButtonCtrl.js || transaction_failed=1
    fi
    if [ "$transaction_failed" -eq 0 ] && [ -e "$MZD_BACKUP_ROOT/touch-ctrl-js" ] && [ -f "$MZD_TOUCH_CTRL_TARGET" ]; then
        mzd_restore_file_from_backup "$MZD_TOUCH_CTRL_TARGET" "$MZD_BACKUP_ROOT/touch-ctrl-js" TouchCtrl.js /jci/gui/common/controls/Touch/js/TouchCtrl.js || transaction_failed=1
    fi
    if [ "$transaction_failed" -eq 0 ] && [ -e "$MZD_BACKUP_ROOT/sm-wcp-conf" ] && [ -f "$MZD_SM_WCP_CONF" ]; then
        mzd_restore_file_from_backup "$MZD_SM_WCP_CONF" "$MZD_BACKUP_ROOT/sm-wcp-conf" sm_WCP.conf /jci/sm/sm_WCP.conf || transaction_failed=1
    fi
    if [ "$transaction_failed" -eq 0 ] && [ -e "$MZD_BACKUP_ROOT/gui-css-common" ] && [ -f "$MZD_GUI_CSS_TARGET" ]; then
        mzd_restore_file_from_backup "$MZD_GUI_CSS_TARGET" "$MZD_BACKUP_ROOT/gui-css-common" common.css /jci/gui/common/css/common.css || transaction_failed=1
    fi
    if [ "$transaction_failed" -eq 0 ] && [ -e "$MZD_BACKUP_ROOT/gui-css-framework" ] && [ -f "$MZD_GUI_FRAMEWORK_CSS_TARGET" ]; then
        mzd_restore_file_from_backup "$MZD_GUI_FRAMEWORK_CSS_TARGET" "$MZD_BACKUP_ROOT/gui-css-framework" framework.css /jci/gui/framework/css/framework.css || transaction_failed=1
    fi
    if [ "$transaction_failed" -eq 0 ] && [ -e "$MZD_BACKUP_ROOT/gui-framework-js" ] && [ -f "$MZD_GUI_FRAMEWORK_JS_TARGET" ]; then
        mzd_restore_file_from_backup "$MZD_GUI_FRAMEWORK_JS_TARGET" "$MZD_BACKUP_ROOT/gui-framework-js" framework.js /jci/gui/framework/js/framework.js || transaction_failed=1
    fi
    if [ "$transaction_failed" -eq 0 ] && [ -e "$MZD_BACKUP_ROOT/jci-logger-script" ] && [ -f "$MZD_JCI_LOG_SCRIPT_TARGET" ]; then
        mzd_restore_file_from_backup "$MZD_JCI_LOG_SCRIPT_TARGET" "$MZD_BACKUP_ROOT/jci-logger-script" start_logger.sh /jci/scripts/start_logger.sh || transaction_failed=1
    fi
    for _tt_ivf in TranLogo.ivf LoopLogo.ivf ExitLogo.ivf; do
        if [ "$transaction_failed" -eq 0 ] && [ -e "$MZD_BACKUP_ROOT/boot-anim-$_tt_ivf" ] && [ -f "$MZD_RESOURCES_DIR/$_tt_ivf" ]; then
            mzd_restore_file_from_backup "$MZD_RESOURCES_DIR/$_tt_ivf" "$MZD_BACKUP_ROOT/boot-anim-$_tt_ivf" "$_tt_ivf" "/jci/resources/$_tt_ivf" || transaction_failed=1
        fi
    done
fi

if [ "$transaction_failed" -eq 0 ]; then
    mzd_validate_target_common "$MZD_COMMON_TARGET" "$WANTED_COMMON_STATE" || transaction_failed=1
    [ "$(mzd_read_nvram bus_bcm_speed_restriction 2>/dev/null)" = "$WANTED_BUS_STATE" ] || transaction_failed=1
    [ "$(mzd_read_nvram lvds_speed_restriction 2>/dev/null)" = "$WANTED_LVDS_STATE" ] || transaction_failed=1
fi

if [ "$transaction_failed" -ne 0 ]; then
    mzd_log "ERROR: transaction verification failed"
    rollback_touch_transaction || true
    return 1
fi

MZD_TRANSACTION_ACTIVE=0
mzd_log "transaction complete: Common.js=$WANTED_COMMON_STATE, NVRAM=$WANTED_BUS_STATE/$WANTED_LVDS_STATE, oem-aa-mod=$OEM_AA_ACTION, suite_applied=${MZD_SUITE_APPLIED:-none}, suite_skipped=${MZD_SUITE_SKIPPED:-none}"
return 0
