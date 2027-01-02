import type { Messages } from './fr'

const billsCount = (n: number) => (n === 0 ? 'No bills' : n === 1 ? '1 bill' : `${n} bills`)

const list = new Intl.ListFormat('en-GB', { style: 'long', type: 'conjunction' })

const nth = (day: number) => {
  const rule = new Intl.PluralRules('en-GB', { type: 'ordinal' }).select(day)
  return `${day}${{ one: 'st', two: 'nd', few: 'rd', zero: 'th', many: 'th', other: 'th' }[rule]}`
}

// Libellés anglais de la maquette MainEN : « bills » pour les charges fixes
export const en: Messages = {
  brand: 'Tout Compte Fait',
  list: (items: readonly string[]) => list.format(items),
  memberFallback: (index: number) => `Person ${index + 1}`,
  chargesCount: billsCount,
  saveError: "Couldn't save on this device",
  loadError: "This device's data can't be read.",
  undo: 'Undo',
  dismiss: 'Dismiss',
  equalFallback: {
    zeroAmount: '€0',
    zero: 'One income is',
    missing: "One income hasn't been entered",
    rest: ': the split is ',
    end: ' for now.',
  },
  defaultCategories: {
    housing: 'Housing',
    energy: 'Energy',
    water: 'Water',
    telecom: 'Internet & phone',
    insurance: 'Insurance',
    subscriptions: 'Subscriptions',
    transport: 'Transport',
    misc: 'Other',
  },
  examples: [
    { label: 'Rent', categoryId: 'housing' },
    { label: 'Electricity', categoryId: 'energy' },
    { label: 'Gas', categoryId: 'energy' },
    { label: 'Water', categoryId: 'water' },
    { label: 'Internet', categoryId: 'telecom' },
    { label: 'Home insurance', categoryId: 'insurance' },
  ],
  errors: {
    amount: 'Enter an amount above €0',
    label: 'Give this bill a name',
    income: 'Enter a valid amount, for example €2,300.00',
    importFailed: "This file isn't a Tout Compte Fait export, or it's damaged.",
  },

  nav: {
    label: 'Main navigation',
    month: 'Month',
    charges: 'Bills',
    household: 'Household',
    accounts: 'Accounts',
    year: 'Year',
    settings: 'Settings',
    local: 'Data on this device',
  },

  dashboard: {
    total: (joint: string) => `${joint} in total, covering the joint account's bills`,
    toJoint: 'To transfer',
  },

  transfers: {
    split: 'Split by income',
    seeDetail: "See how it's calculated",
    nothing: 'Nothing to transfer',
    alreadyMore: (name: string) => `${name} already pays more than their share from their account.`,
    onJoint: 'to the joint account',
    directly: (name: string) => `to ${name}, directly`,
    explainPays: (name: string) => `${name} pays `,
    explainShare: ' from their account. Their share is ',
    explainEnd: (others: readonly string[]) =>
      `: ${list.format(others)} ${others.length > 1 ? 'pay' : 'pays'} them back the difference.`,
    emptyTitle: 'Nothing to transfer yet',
    emptyText:
      "Add your fixed bills: rent, energy, subscriptions. You'll see right away how much each of you transfers to the joint account.",
    emptyAdd: 'Add a bill',
  },

  detail: {
    title: 'How it’s calculated',
    back: 'Back',
    intro: (total: string) => `${total} of fixed bills a month, split by income.`,
    share: 'Share of the bills',
    alreadyPaid: 'Already paid from their account',
    toJoint: 'To transfer to the joint account',
    together: 'Together',
    togetherEnd: ', covering the bills paid from the joint account',
    directly: (name: string) => `To ${name}, directly`,
  },

  month: {
    now: 'This month',
    planned: 'Planned',
    kept: 'Kept as it was',
    previous: 'Previous month',
    next: 'Next month',
    backToNow: 'Back to this month',
    toTransfer: (before: string | null) =>
      before
        ? `To transfer to the joint account before ${before}`
        : 'To transfer to the joint account',
    toTransferNegative: (before: string | null) =>
      before ? `What to transfer before ${before}` : 'What to transfer',
    allDone: (month: string) => `Everything is transferred for ${month}`,
    past: (month: string) => `${month} transfers`,
    mark: 'Mark as transferred',
    markOf: (name: string) => `Mark as transferred: ${name}`,
    done: (day: string) => `Transferred on ${day}`,
    doneOther: (amount: string, day: string) => `${amount} transferred on ${day}`,
    undoOf: (name: string, done: string) => `${name}: ${done}. Undo`,
    falls: (month: string) => `What's due in ${month}`,
    nothingFalls: 'No known payment this month.',
    passed: 'passed',
    today: (day: string) => `Today, ${day}`,
    noDay: 'no date',
    fallsReady: (items: readonly string[]) =>
      `${list.format(items)}: already set aside on the joint account, month after month. Your transfers don't change.`,
    fallsShort: (label: string, saved: string, since: string, missing: string) =>
      `${label}: ${saved} set aside by your transfers since ${since}. The joint account may be ${missing} short.`,
    waiting: (amount: string, items: readonly string[]) =>
      `${amount} of your transfers is set aside for later: ${items.join(', ')}.`,
    waitingItem: (label: string, month: string | null) =>
      month ? `${label} (${month})` : `${label} (no date)`,
    undated: (n: number) =>
      n === 1 ? 'Say when the undated bill is due' : `Say when ${n} undated bills are due`,
    changes: (n: number, previous: string) =>
      `${n === 1 ? '1 change' : `${n} changes`} since ${previous}`,
    carriedNote: (month: string) =>
      `Carried-over month: the app wasn't opened in ${month}. The previous month's bills are reused.`,
  },

  compare: {
    title: (previous: string) => `Compared with ${previous}`,
    total: 'Fixed bills per month',
    same: 'Unchanged',
    nothing: 'No bill added, removed or changed.',
    added: 'Added',
    removed: 'Removed',
    changed: 'Changed',
    fields: {
      label: 'name',
      amount: 'amount',
      frequency: 'frequency',
      account: 'account',
      category: 'category',
    },
    changedFields: (fields: readonly string[]) => `Changed: ${list.format(fields)}`,
    becomes: 'becomes',
  },

  year: {
    kicker: 'Month by month',
    previous: 'Previous year',
    next: 'Next year',
    monthly: 'You transfer to the joint account every month',
    steady: 'The same amount all year, even when a month is heavier.',
    steps: (items: readonly string[]) => `${items.join(', ')}.`,
    step: (amount: string, month: string) => `${amount} from ${month}`,
    falls: "What's due, all accounts together",
    total: 'Over the year',
    totalSince: (month: string) => `Since ${month}`,
  },

  dates: {
    title: 'When are your bills due?',
    intro: "The day of the payment is enough. Leave blank the ones you don't know.",
    on: 'on',
    dayOf: (label: string) => `${label}: payment day`,
    monthOf: (label: string) => `${label}: month of the next payment`,
    month: 'Month',
    left: (n: number) =>
      n === 0
        ? 'All your bills have a date.'
        : `${n === 1 ? '1 bill has' : `${n} bills have`} no date: your transfers don't depend on it.`,
    finish: 'See my month',
    later: 'Later',
  },

  onboarding: {
    step: (n: number) => `${n} / 2`,
    title1: 'Who lives in this household?',
    intro1:
      'Everyone’s first name and net income. The income-based shares are worked out right away.',
    addPerson: 'Add a person',
    removePerson: (name: string) => `Remove ${name}`,
    person: (n: number) => `Person ${n}`,
    firstName: 'First name',
    income: 'Monthly net income',
    placeholders: ['E.g. Alex', 'E.g. Sam', 'E.g. Camille', 'E.g. Louis', 'E.g. Robin', 'E.g. Lou'],
    local: 'Everything stays on this device. No account to create.',
    next: 'Continue',
    import: 'I already have a file: import it',
    title2: 'Your first bills',
    intro2:
      'Tick, enter the monthly amount and the account that pays. You can change everything later.',
    paidFrom: 'Paid from:',
    jointAccount: 'Joint account',
    amountOf: (label: string) => `Amount for ${label}`,
    paidFromJoint: 'Paid from the joint account',
    paidFromMember: (name: string) => `Paid by ${name}`,
    onJoint: 'to the joint account',
    finish: 'See the transfers',
    skip: 'Skip this step',
  },

  charges: {
    kicker: 'Fixed bills',
    total: 'Total per month',
    joint: 'Joint account',
    accountOf: (name: string) => `${name}'s account`,
    add: 'Add',
    perMonth: 'per month',
    filter: 'Category',
    allCategories: 'All categories',
    selection: (count: number, total: string) =>
      `${count === 1 ? '1 bill' : `${count} bills`} · ${total} per month`,
    noCategory: 'No category',
    every: { monthly: 'every month', quarterly: 'every 3 months', yearly: 'once a year' },
    everyMonthOn: (day: number) => `on the ${nth(day)} of each month`,
    nextOn: (amount: string, day: string) => `${amount} on ${day}`,
    notDated: (amount: string, every: string) => `${amount} ${every}`,
    startsIn: (month: string) => `from ${month}`,
    becomes: (what: string, month: string) => `${what} from ${month}`,
    per: { monthly: 'month', quarterly: 'quarter', yearly: 'year' },
    deleted: (label: string) => `${label} deleted`,
    examples: 'Common examples',
    addExample: (label: string) => `Add ${label}`,
    empty: 'No bills yet. Tap an example or “Add”, then say which account pays it.',
  },

  form: {
    newTitle: 'New bill',
    editTitle: 'Edit bill',
    close: 'Close',
    amount: 'Amount',
    amountPlaceholder: '€0.00',
    label: 'Name',
    labelPlaceholder: 'E.g. Water',
    frequency: 'Frequency',
    frequencies: { monthly: 'Monthly', quarterly: 'Quarterly', yearly: 'Yearly' },
    paidFrom: 'Paid from',
    joint: 'Joint',
    route: 'Which of your accounts?',
    category: 'Category',
    newCategory: '+ New category…',
    newCategoryName: 'Name of the new category',
    next: 'Next payment',
    pickDate: 'Pick a date',
    clearDate: 'Remove the date',
    noDate:
      "Optional. Without a date, the bill counts in your transfers but doesn't show on the right day of the month.",
    thenMonthly: (day: number) => `Then on the ${nth(day)} of each month.`,
    thenQuarterly: (days: readonly string[]) => `Then on ${days.join(', ')}, and so on.`,
    thenYearly: (day: string) => `Then on ${day} every year.`,
    startsIn: (month: string) => `Will count in your transfers from ${month}.`,
    shortfall: (missing: string) =>
      `The first time, the joint account will be ${missing} short: your transfers won't have had time to set it all aside.`,
    monthlyEquivalent: 'In your transfers, every month',
    plannedChange: 'Planned change',
    cancelPlanned: 'Cancel this change',
    add: 'Add bill',
    save: 'Save',
    delete: 'Delete bill',
  },

  terms: {
    titleAmount: (label: string, amount: string) => `${label} becomes ${amount}`,
    title: (label: string) => `${label} changes`,
    question: 'From when?',
    insteadOf: (amount: string) => `Instead of ${amount}. From when?`,
    later: 'Later',
    firstMonth: 'First month it applies',
    impact: (month: string) => `Transfers to the joint account, from ${month}`,
    alreadyDone: (name: string, amount: string, month: string) =>
      `${name} has already transferred ${amount} for ${month}: that transfer stays marked as done.`,
    nowNote: "This month's transfers change right away.",
    laterNote: (label: string) =>
      `Until then, nothing changes for ${label} and your transfers stay the same.`,
    confirm: (month: string) => `Change from ${month}`,
    cancel: 'Cancel',
    saved: (label: string, month: string) => `${label} will change in ${month}`,
  },

  deletion: {
    title: (label: string) => `Delete “${label}”?`,
    summary: (amount: string, per: string, account: string) =>
      `${amount} per ${per}, paid from ${account}.`,
    jointAccount: 'the joint account',
    memberAccount: (name: string) => `${name}'s account`,
    impact: 'New transfers to the joint account',
    confirm: 'Delete',
    cancel: 'Cancel',
  },

  household: {
    kicker: 'Household',
    title: 'Who is in the household',
    hint: 'Net income after tax, excluding bonuses.',
    firstName: 'First name',
    income: 'Monthly net income',
    total: 'Household total',
    add: 'Add a person',
    full: 'Six people at most.',
    remove: (name: string) => `Remove ${name}`,
    removed: (name: string) => `${name} is no longer in the household`,
    removal: {
      title: (name: string) => `Remove ${name} from the household?`,
      noCharges: 'No bill is paid from their account.',
      charges: (n: number) =>
        n === 1
          ? 'The bill paid from their account moves to the joint account.'
          : `The ${n} bills paid from their account move to the joint account.`,
      confirm: 'Remove',
      cancel: 'Cancel',
    },
  },

  settings: {
    kicker: 'Settings',
    theme: 'Theme',
    themes: { system: 'System', light: 'Light', dark: 'Dark' },
    language: 'Language',
    organisation: 'Organisation',
    categories: 'Categories',
    data: 'Data',
    export: 'Export',
    exportHint: '.json file',
    import: 'Import',
    sendTo: 'Send to…',
    erase: 'Erase everything',
    about: 'About',
    news: "What's new",
    source: 'Source code',
    licence: 'Licence',
    newTab: '(new tab)',
    promise: 'Free, no account, no tracking. Your data stays on this device.',
    exported: 'Export saved',
    withPersonal: {
      title: 'Include your accounts?',
      text: 'The Accounts tab is yours alone. Leave it out if someone else will receive this data.',
      household: 'Household only',
      all: 'Household and my accounts',
      cancel: 'Cancel',
    },
  },

  personal: {
    kicker: 'My accounts',
    tabs: { transfers: 'Transfers', accounts: 'Accounts', goals: 'Goals' },
    setup: {
      title: 'Your own accounts',
      intro:
        "How much to move from one account to another, and what's left. Your household bills are already in: nothing to enter twice.",
      who: 'You are',
      main: 'The account your income goes to',
      mainPlaceholder: 'E.g. Monzo',
      private:
        'These accounts stay on this device. The summary never shows them, and they are only sent if you ask.',
      start: 'Start',
      ownerGone: 'The person these accounts belong to is no longer in the household.',
      keep: 'Keep these accounts',
    },
    transfers: {
      from: (name: string) => `To transfer from ${name}`,
      then: (name: string) => `Then from ${name}`,
      none: 'Nothing to transfer this month.',
      before: (day: string) => `Before ${day}.`,
      joint: 'Joint account',
      share: (due: string, paid: string | null) =>
        paid
          ? `Your share of the household, ${due}, minus ${paid} already paid from your accounts.`
          : `Your share of the household, ${due}.`,
      direct: (items: readonly string[]) => `Including ${list.format(items)}, directly.`,
      directItem: (amount: string, name: string) => `${amount} to ${name}`,
      covers: (items: readonly string[]) => `For ${list.format(items)}.`,
      received: (amount: string) =>
        `You pay more than your share of the household: ${amount} to receive.`,
      left: (name: string) => `Left in ${name}`,
      leftHint: (income: string) =>
        `Out of ${income} of income, once everything is paid and moved.`,
      missing: (amount: string, name: string) =>
        `${name} is ${amount} short every month. Lower a transfer or an expense.`,
      incomeMissing: "Your income hasn't been entered: what's left is wrong for now.",
      fillIncome: 'Enter my income',
      parts: {
        household: 'Household, your share',
        spending: 'Personal expenses',
        savings: 'Savings',
        investments: 'Investments',
        rest: 'Left',
      },
    },
    accounts: {
      kinds: { current: 'Current account', savings: 'Savings', investment: 'Investment' },
      main: 'Main account',
      left: 'left per month',
      gets: 'received per month',
      empty: 'No transactions.',
      edit: (name: string) => `Edit ${name}`,
      income: 'Net income',
      incomeFrom: 'from the household',
      received: 'Household repayment',
      householdCharge: 'household bill',
      toJoint: 'Your share of the household',
      toJointHint: 'calculated transfer',
      computed: 'Calculated transfer',
      from: (name: string) => `from ${name}`,
      to: (name: string) => `to ${name}`,
      otherIncome: 'income',
      spending: 'expense',
      add: 'Add an account',
      addMove: 'Transaction',
    },
    accountForm: {
      newTitle: 'New account',
      editTitle: 'Edit account',
      name: 'Name',
      placeholder: 'E.g. Savings account',
      kind: 'Type',
      hints: {
        current: 'Money passes through: expenses or transfers leave from it.',
        savings: 'What goes in is set aside, not spent.',
        investment: 'Shares, funds: what goes in is invested, not spent.',
      },
      kindLocked: "This account is already in use: its type can't change.",
      main: 'Main account: it receives the income and funds the others',
      error: 'Give this account a name',
      add: 'Add account',
      save: 'Save',
      delete: 'Delete account',
      deleteTitle: (name: string) => `Delete “${name}”?`,
      deleteText: (moves: number, charges: number) => {
        const parts = [
          moves === 0
            ? ''
            : moves === 1
              ? 'Its transaction goes too.'
              : `Its ${moves} transactions go too.`,
          charges === 0
            ? ''
            : charges === 1
              ? 'The household bill paid from it moves to the main account.'
              : `The ${charges} household bills paid from it move to the main account.`,
        ].filter(Boolean)
        return parts.length > 0 ? parts.join(' ') : 'Nothing goes through this account.'
      },
      deleted: (name: string) => `${name} deleted`,
    },
    moveForm: {
      newTitle: 'New transaction',
      editTitle: 'Edit transaction',
      direction: 'Direction',
      directions: { in: 'Income', out: 'Expense', between: 'Transfer' },
      placeholder: 'E.g. Mobile',
      error: 'Give this transaction a name',
      from: 'From',
      to: 'To',
      day: 'Day of the month',
      noDay: 'No date',
      hints: {
        in: 'On top of the net income, already taken from the household.',
        out: 'An expense of your own. Shared bills go in Bills.',
        current: 'Money moving between your accounts.',
        savings: 'Counted as savings, not as an expense.',
        investment: 'Counted as an investment, not as an expense.',
      },
      oneAccount: 'Add another account first.',
      left: (name: string) => `Left in ${name}`,
      add: 'Add transaction',
      save: 'Save',
      delete: 'Delete transaction',
      deleted: (label: string) => `${label} deleted`,
    },
    goals: {
      of: (target: string, monthly: string, months: number) =>
        `of ${target}, or ${monthly} a month over ${months === 1 ? '1 month' : `${months} months`}`,
      reached: 'Goal reached.',
      onTrack: (planned: string, end: string, month: string) =>
        `At ${planned} a month, you're on track: ${end} by the end of ${month}.`,
      behind: (planned: string, gap: string, pace: string, month: string) =>
        `At ${planned} a month, you'll be ${gap} short. To finish on time: ${pace} a month until the end of ${month}.`,
      over: (gap: string) => `The period is over: ${gap} short.`,
      accounts: (names: readonly string[]) => `Account: ${list.format(names)}.`,
      noAccount: 'No account counts towards this goal: edit it to choose one.',
      how: "A box fills in when the month's transfer is marked as done.",
      cell: (month: string, what: string) => `${month}: ${what}`,
      nothing: 'nothing',
      upcoming: 'upcoming',
      edit: (name: string) => `Edit ${name}`,
      fix: 'Correct a month',
      fixTitle: 'What was set aside',
      fixMonth: 'Month',
      fixAmount: 'Amount',
      fixHint: 'Leave empty to use the transfers marked as done.',
      fixSave: 'Save',
      cancel: 'Cancel',
      add: 'Add a goal',
      empty: 'No goals. Set an amount to put aside each month, and follow it.',
      needAccount: 'A goal follows a savings or investment account. Add one first.',
    },
    goalForm: {
      newTitle: 'New goal',
      editTitle: 'Edit goal',
      monthly: 'To set aside each month',
      name: 'Name',
      placeholder: 'E.g. Emergency fund',
      from: 'From',
      to: 'To',
      accounts: 'Accounts that count',
      total: (total: string, months: number) =>
        `That's ${total} over ${months === 1 ? '1 month' : `${months} months`}.`,
      errorName: 'Give this goal a name',
      errorPeriod: 'The end is before the start',
      errorAccounts: 'Choose at least one account',
      add: 'Add goal',
      save: 'Save',
      delete: 'Delete goal',
      deleted: (name: string) => `${name} deleted`,
    },
  },

  importSheet: {
    title: 'Replace your data?',
    summary: (date: string, charges: string, names: readonly string[]) =>
      `Exported on ${date} · ${charges} · ${list.format(names)}`,
    warning:
      'Your current incomes, names, bills and history will be replaced by those in the file. This cannot be undone.',
    warningDevice:
      'Your current incomes, names, bills and history will be replaced by those from the other device. This cannot be undone.',
    replace: 'Replace',
    exportFirst: 'Export my data first',
    cancel: 'Cancel',
    personalReplaced: 'Your personal accounts will be replaced too.',
    personalKept: 'Your personal accounts stay as they are.',
    replaced: 'Data imported',
    errorTitle: "Can't import",
    errorKept: "Your current data hasn't been changed.",
    another: 'Choose another file',
    close: 'Close',
  },

  sync: {
    section: 'Other device',
    send: 'Send my data',
    sendHint: 'animated QR code',
    receive: 'Receive data',
    receiveHint: 'with the camera',
    deviceName: 'Other device',
    onboardingReceive: "It's on another device: receive it",
    sendTitle: 'Send to another device',
    sendSteps: [
      'On the other device, open Settings then “Receive data” (or the welcome screen, on first launch).',
      'Point its camera at this code until it is done: it changes by itself.',
    ],
    preparing: 'Preparing the code…',
    sendFailed: 'Cannot prepare the code on this device. Use a file instead: Export, then Import.',
    qrLabel: (frame: number, count: number) => `QR code, frame ${frame} of ${count}`,
    frame: (frame: number, count: number) => `Frame ${frame} / ${count}`,
    pause: 'Pause',
    resume: 'Resume',
    local: 'Nothing goes through the internet: the code passes straight from a screen to a camera.',
    done: 'Done',
    personal: 'Include my personal accounts',
    personalHint: 'Only tick this if the other device is yours.',
    receiveTitle: 'Receive from another device',
    receiveSteps:
      'On the other device: Settings, then “Send my data”. Point at its screen and keep the whole code in view.',
    camera: 'Camera view',
    starting: 'Opening the camera…',
    aim: "Point at the other device's code.",
    progress: (got: number, count: number) => `${got} of ${count} frames received`,
    denied:
      'Camera access is denied. Allow it in the browser settings, or use a file instead: Export, then Import.',
    unavailable: 'The camera cannot be used here. Use a file instead: Export, then Import.',
    invalid: "This data doesn't come from Tout Compte Fait, or it is damaged.",
    newer: 'The other device runs a newer version. Update this one, then try again.',
    retry: 'Try again',
    close: 'Close',
  },

  eraseSheet: {
    title: 'Erase everything?',
    text: (charges: string) =>
      `The incomes, the names, the history and ${charges} will be deleted from this device. Nothing is kept anywhere else: this cannot be undone.`,
    personal: 'Your personal accounts too.',
    charges: (n: number) => (n === 0 ? 'the categories' : n === 1 ? 'the bill' : `the ${n} bills`),
    confirm: 'Erase everything',
  },

  recap: {
    open: 'Send the summary',
    title: 'Send the summary',
    heading: (month: string) => `Tout Compte Fait · ${month}`,
    before: (day: string) => `To transfer before ${day}`,
    line: (name: string, what: string) => `${name}: ${what}`,
    nothing: 'nothing to transfer',
    onJoint: (amount: string) => `${amount} to the joint account`,
    toPerson: (amount: string, name: string) => `${amount} to ${name}`,
    total: (amount: string) => `Total: ${amount} (joint account bills)`,
    hint: 'Opens with your usual apps: Messages, WhatsApp, email…',
    share: 'Share…',
    copy: 'Copy the text',
    copied: 'Text copied',
    copyFailed: "Couldn't copy: select the text by hand",
  },

  news: {
    title: "What's new",
    back: 'Back to settings',
  },

  update: {
    available: 'New version available',
    reload: 'Reload',
  },

  install: {
    title: 'Install on iPhone',
    intro: 'Offline, full screen, like a real app.',
    step1: ['Tap ', 'Share', ' in the Safari toolbar'],
    step2: ['Choose ', 'Add to Home Screen', ''],
    step3: ['Tap ', 'Add', ''],
    ok: 'Got it',
    never: "Don't show again",
  },

  categories: {
    title: 'Categories',
    back: 'Back to settings',
    rename: (name: string) => `Rename ${name}`,
    renameLabel: (count: number) => `Rename · ${billsCount(count)}`,
    newLabel: 'New category',
    add: 'New category',
    delete: 'Delete',
    cancel: 'Cancel',
    save: 'Save',
    note: 'Deleting a category keeps its bills: they move to “No category”.',
    duplicate: 'A category already has this name.',
    deleted: (name: string) => `Category “${name}” deleted`,
  },
}
