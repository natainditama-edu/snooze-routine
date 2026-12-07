export interface TranslationDictionary {
  appName: string;
  languageLabel: string;
  onboarding: {
    title: string;
    subtitle: string;
    permissionsTitle: string;
    grantAllBtn: string;
    requestingBtn: string;
    allowBtn: string;
    statusGranted: string;
    statusDenied: string;
    statusPrompt: string;
    cameraTitle: string;
    cameraDesc: string;
    micTitle: string;
    micDesc: string;
    notifTitle: string;
    notifDesc: string;
    deniedHelp: string;
    scheduleTitle: string;
    finishBtn: string;
  };
  nav: {
    sleep: string;
    stats: string;
    settings: string;
  };
  status: {
    locked: string;
    scheduled: string;
    tempOpen: string;
    gateCount: string;
  };
  sleepView: {
    pageTitle: string;
    windowLabel: string;
    startsIn: string;
    activeNow: string;
    lockNowBtn: string;
    tempOpenNotice: string;
    relockBtn: string;
    appsTitle: string;
    lockedBadge: string;
    openBadge: string;
    escapeAlertTitle: string;
    escapeAlertBody: string;
    dismissBtn: string;
  };
  music: {
    title: string;
    addBtn: string;
    cancelBtn: string;
    saveBtn: string;
    titleLabel: string;
    titlePlaceholder: string;
    urlLabel: string;
    urlPlaceholder: string;
    invalidUrl: string;
    timerLabel: string;
    customMinLabel: string;
    setBtn: string;
    stopsIn: string;
    timerEnded: string;
    playBtn: string;
    stopBtn: string;
    deleteAria: string;
    openExternalLink: string;
    kindTrack: string;
    kindPlaylist: string;
    platforms: {
      builtin: string;
      spotify: string;
      ytmusic: string;
      youtube: string;
      applemusic: string;
      soundcloud: string;
      audio: string;
    };
  };
  brainDump: {
    title: string;
    inputLabel: string;
    inputPlaceholder: string;
    categoryLabel: string;
    addBtn: string;
    emptyState: string;
    clearDoneBtn: string;
    deleteAria: string;
    toggleAria: string;
    categories: {
      work: string;
      campus: string;
      tomorrow: string;
      personal: string;
    };
  };
  lockOverlay: {
    title: string;
    guardNote: string;
    escapeWarning: string;
    tabMusic: string;
    tabNotes: string;
    tabApps: string;
    wakeFinishBtn: string;
    wakeSavedToast: string;
    emergencyBtn: string;
  };
  challenges: {
    title: string;
    stepOf: string;
    cancelToSleepBtn: string;
    resistedToast: string;
    validating: string;
    nextBtn: string;
    unlockNowBtn: string;
    retryBtn: string;
    cameraDenied: string;
    micDenied: string;
    items: {
      typing_oath: {
        title: string;
        oathText: string;
        oathLabel: string;
        oathPlaceholder: string;
        typoReset: string;
        pasteBlocked: string;
        reasonLabel: string;
        reasonPlaceholder: string;
        submitBtn: string;
      };
      camera_pose: {
        title: string;
        poses: string[];
        startBtn: string;
        steadyHint: string;
        motionWarn: string;
        darkWarn: string;
      };
      mic_humming: {
        title: string;
        startBtn: string;
        bandLabel: string;
        quietWarn: string;
        loudWarn: string;
        steadyOk: string;
      };
      orbit_object: {
        title: string;
        holdHint: string;
        holdBtn: string;
        releasedWarn: string;
        photoHint: string;
        objects: string[];
        startCamBtn: string;
        snapBtn: string;
      };
      camera_sway: {
        title: string;
        startBtn: string;
        moveHint: string;
        stillWarn: string;
      };
    };
  };
  stats: {
    pageTitle: string;
    streakLabel: string;
    bestLabel: string;
    daysUnit: string;
    savedLabel: string;
    hoursUnit: string;
    minsUnit: string;
    gateLabel: string;
    violationsLabel: string;
    notesDoneLabel: string;
    weeklyTitle: string;
    noRecordLabel: string;
    onTimeLabel: string;
    violationLabel: string;
    historyTitle: string;
    historyEmpty: string;
    logKinds: {
      sleep_on_time: string;
      challenge_aborted_saved: string;
      emergency_unlock: string;
      escape_violation: string;
      music_completed: string;
    };
  };
  settings: {
    pageTitle: string;
    languageTitle: string;
    scheduleTitle: string;
    startLabel: string;
    endLabel: string;
    unlockDurationLabel: string;
    minutesSuffix: string;
    autoMusicLabel: string;
    appsTitle: string;
    pwaTitle: string;
    installBtn: string;
    installedBadge: string;
    installHint: string;
    enableNotifBtn: string;
    notifAllowed: string;
    notifBlocked: string;
    aiReadyLabel: string;
    aiLocalLabel: string;
    resetBtn: string;
    resetConfirm: string;
  };
  notifications: {
    escapeTitle: string;
    escapeBody: string;
    musicDoneTitle: string;
    musicDoneBody: string;
    enabledTitle: string;
    enabledBody: string;
  };
  footerNote: string;
}
