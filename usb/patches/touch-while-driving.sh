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
        if [ "$ENTRY_SM_HAS_TAG" = 1 ]; then
            if ! mzd_stage_sm_conf install || ! mzd_publish_sm_conf; then
                rollback_failures=$((rollback_failures + 1))
            fi
        elif [ -e "$MZD_SM_BACKUP_DIR" ]; then
            if ! mzd_stage_sm_conf restore_backup || ! mzd_publish_sm_conf; then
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
OEM_AA_ACTION=none

oem_aa_usb_rc=0
mzd_oem_aa_check_usb "$REPO_DIR" || oem_aa_usb_rc=$?
if [ "$oem_aa_usb_rc" -eq 2 ]; then
    mzd_log "nothing was changed"
    return 1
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

case "$MZD_MODE" in
    install)
        WANTED_COMMON_STATE=patched
        WANTED_BUS_STATE=disable
        WANTED_LVDS_STATE=disable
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
        fi
        ;;
    uninstall)
        WANTED_COMMON_STATE=stock
        WANTED_BUS_STATE=$(mzd_backup_attr nvram_bus_bcm_speed_restriction) || return 1
        WANTED_LVDS_STATE=$(mzd_backup_attr nvram_lvds_speed_restriction) || return 1
        if [ -f "$MZD_SM_CONF" ] && mzd_sm_has_oem_aa "$MZD_SM_CONF"; then
            ENTRY_SM_HAS_TAG=1
        fi
        if [ "$ENTRY_SM_HAS_TAG" = 1 ] || [ -e "$MZD_SM_BACKUP_DIR" ] || [ -f "$MZD_OEM_AA_TARGET" ]; then
            if [ -f "$MZD_SM_CONF" ]; then
                mzd_record_sm_attrs "$MZD_SM_CONF" || return 1
            fi
            OEM_AA_ACTION=uninstall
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
    if ! mzd_stage_sm_conf install; then
        mzd_log "ERROR: could not stage updated sm.conf for oem-aa-mod; managed state was not changed"
        return 1
    fi
elif [ "$OEM_AA_ACTION" = uninstall ] && [ "$ENTRY_SM_HAS_TAG" = 1 ]; then
    if [ -e "$MZD_SM_BACKUP_DIR" ]; then
        mzd_stage_sm_conf restore_backup || return 1
    else
        mzd_stage_sm_conf uninstall || return 1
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
    if [ "$transaction_failed" -eq 0 ]; then
        if mzd_publish_sm_conf; then
            MZD_SM_MODIFIED=1
        else
            transaction_failed=1
        fi
    fi
    if [ "$transaction_failed" -eq 0 ]; then
        mzd_sm_has_oem_aa "$MZD_SM_CONF" || transaction_failed=1
    fi
elif [ "$transaction_failed" -eq 0 ] && [ "$OEM_AA_ACTION" = uninstall ]; then
    if [ "$ENTRY_SM_HAS_TAG" = 1 ]; then
        if mzd_publish_sm_conf; then
            MZD_SM_MODIFIED=1
        else
            transaction_failed=1
        fi
        if [ "$transaction_failed" -eq 0 ] && mzd_sm_has_oem_aa "$MZD_SM_CONF"; then
            transaction_failed=1
        fi
    fi
    if [ "$transaction_failed" -eq 0 ] && [ -f "$MZD_OEM_AA_TARGET" ]; then
        rm -f "$MZD_OEM_AA_TARGET" || transaction_failed=1
        mzd_log "removed oem-aa-mod shim $MZD_OEM_AA_TARGET"
    fi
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
mzd_log "transaction complete: Common.js=$WANTED_COMMON_STATE, NVRAM=$WANTED_BUS_STATE/$WANTED_LVDS_STATE, oem-aa-mod=$OEM_AA_ACTION"
return 0
