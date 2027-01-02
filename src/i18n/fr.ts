import type { Frequency } from '../domain/types'

const chargesCount = (n: number) =>
  n === 0 ? 'Aucune charge' : n === 1 ? '1 charge' : `${n} charges`

const list = new Intl.ListFormat('fr', { style: 'long', type: 'conjunction' })

const nth = (day: number) => (day === 1 ? '1er' : String(day))

export const fr = {
  brand: 'Tout Compte Fait',
  /** « Alex, Sam et Robin » */
  list: (items: readonly string[]) => list.format(items),
  memberFallback: (index: number) => `Membre ${index + 1}`,
  chargesCount,
  saveError: 'Enregistrement impossible sur cet appareil',
  loadError: 'Les données de cet appareil sont illisibles.',
  undo: 'Annuler',
  dismiss: 'Fermer',
  equalFallback: {
    zeroAmount: '0 €',
    zero: 'Un revenu est à',
    missing: "Un revenu n'est pas renseigné",
    rest: ' : la répartition passe à ',
    end: ' en attendant.',
  },
  // Noms des catégories créées au premier lancement
  defaultCategories: {
    housing: 'Logement',
    energy: 'Énergie',
    water: 'Eau',
    telecom: 'Internet & téléphone',
    insurance: 'Assurances',
    subscriptions: 'Abonnements',
    transport: 'Transport',
    misc: 'Divers',
  },
  // Charges courantes proposées à l'onboarding et dans la liste vide
  examples: [
    { label: 'Loyer', categoryId: 'housing' },
    { label: 'Électricité', categoryId: 'energy' },
    { label: 'Gaz', categoryId: 'energy' },
    { label: 'Eau', categoryId: 'water' },
    { label: 'Internet', categoryId: 'telecom' },
    { label: 'Assurance habitation', categoryId: 'insurance' },
  ],
  errors: {
    amount: 'Indiquez un montant supérieur à 0 €',
    label: 'Donnez un nom à cette charge',
    income: 'Indiquez un montant valide, par exemple 2 300,00 €',
    importFailed: "Ce fichier n'est pas un export Tout Compte Fait, ou il est endommagé.",
  },

  nav: {
    label: 'Navigation principale',
    month: 'Mois',
    charges: 'Charges',
    household: 'Foyer',
    accounts: 'Comptes',
    year: 'Année',
    settings: 'Réglages',
    local: 'Données sur cet appareil',
  },

  dashboard: {
    total: (joint: string) => `${joint} au total, soit les charges du joint`,
    toJoint: 'À virer',
  },

  transfers: {
    split: 'Répartition au prorata',
    seeDetail: 'Voir le détail du calcul',
    nothing: 'Rien à virer',
    alreadyMore: (name: string) => `${name} paie déjà plus que sa part depuis son compte.`,
    onJoint: 'sur le joint',
    directly: (name: string) => `à ${name}, directement`,
    explainPays: (name: string) => `${name} paie `,
    explainShare: ' depuis son compte. Sa part est de ',
    explainEnd: (others: readonly string[]) =>
      ` : ${list.format(others)} ${others.length > 1 ? 'lui remboursent' : 'lui rembourse'} la différence.`,
    emptyTitle: "Rien à virer pour l'instant",
    emptyText:
      'Ajoutez vos charges fixes : loyer, énergie, abonnements. Vous saurez aussitôt combien chacun vire sur le compte joint.',
    emptyAdd: 'Ajouter une charge',
  },

  detail: {
    title: 'Détail du calcul',
    back: 'Retour',
    intro: (total: string) =>
      `${total} de charges fixes par mois, réparties au prorata des revenus.`,
    share: 'Part des charges',
    alreadyPaid: 'Déjà payé depuis son compte',
    toJoint: 'À virer sur le joint',
    together: 'Ensemble',
    togetherEnd: ', soit les charges payées par le joint',
    directly: (name: string) => `À ${name}, directement`,
  },

  month: {
    now: 'Ce mois-ci',
    planned: 'Prévu',
    kept: 'Gardé tel quel',
    previous: 'Mois précédent',
    next: 'Mois suivant',
    backToNow: 'Revenir à ce mois-ci',
    toTransfer: (before: string | null) =>
      before ? `À virer sur le joint avant le ${before}` : 'À virer sur le compte joint',
    toTransferNegative: (before: string | null) =>
      before ? `Ce qu'il faut virer avant le ${before}` : "Ce qu'il faut virer",
    allDone: (month: string) => `Tout est viré pour ${month}`,
    past: (month: string) => `Virements de ${month}`.replace(/de (?=[ao])/, "d'"),
    mark: 'Marquer comme viré',
    markOf: (name: string) => `Marquer comme viré : ${name}`,
    done: (day: string) => `Viré le ${day}`,
    /** Le montant a changé depuis le virement. */
    doneOther: (amount: string, day: string) => `${amount} virés le ${day}`,
    undoOf: (name: string, done: string) => `${name} : ${done}. Annuler`,
    falls: (month: string) => `Ce qui tombe en ${month}`,
    nothingFalls: 'Aucun prélèvement connu ce mois-ci.',
    passed: 'passé',
    today: (day: string) => `Aujourd'hui, ${day}`,
    noDay: 'sans date',
    fallsReady: (items: readonly string[]) =>
      `${list.format(items)} : déjà mis de côté sur le joint, mois après mois. Vos virements ne changent pas.`,
    fallsShort: (label: string, saved: string, since: string, missing: string) =>
      `${label} : ${saved} mis de côté par vos virements depuis ${since}. Il peut manquer ${missing} sur le joint.`,
    waiting: (amount: string, items: readonly string[]) =>
      `${amount} de vos virements sont mis de côté pour plus tard : ${items.join(', ')}.`,
    waitingItem: (label: string, month: string | null) =>
      month ? `${label} (${month})` : `${label} (sans date)`,
    undated: (n: number) =>
      n === 1
        ? 'Dire quand tombe la charge sans date'
        : `Dire quand tombent ${n} charges sans date`,
    changes: (n: number, previous: string) =>
      `${n === 1 ? '1 changement' : `${n} changements`} depuis ${previous}`,
    carriedNote: (month: string) =>
      `Mois reconduit : l'app n'a pas été ouverte en ${month}. Les charges du mois précédent sont reprises.`,
  },

  compare: {
    title: (previous: string) => `Par rapport à ${previous}`,
    total: 'Charges fixes par mois',
    same: 'Inchangé',
    nothing: 'Aucune charge ajoutée, retirée ni modifiée.',
    added: 'Ajoutées',
    removed: 'Retirées',
    changed: 'Modifiées',
    fields: {
      label: 'libellé',
      amount: 'montant',
      frequency: 'fréquence',
      account: 'compte',
      category: 'catégorie',
    },
    changedFields: (fields: readonly string[]) => `Modifié : ${list.format(fields)}`,
    becomes: 'devient',
  },

  year: {
    kicker: 'Mois par mois',
    previous: 'Année précédente',
    next: 'Année suivante',
    monthly: 'Vous virez chaque mois sur le joint',
    steady: "Le même montant toute l'année, même quand un mois est plus chargé.",
    steps: (items: readonly string[]) => `${items.join(', ')}.`,
    step: (amount: string, month: string) => `${amount} dès ${month}`,
    falls: 'Ce qui tombe, tous comptes confondus',
    total: "Sur l'année",
    totalSince: (month: string) => `Depuis ${month}`,
  },

  dates: {
    title: 'Quand tombent vos charges\u00a0?',
    intro: 'Le jour du prélèvement suffit. Laissez vides celles que vous ne connaissez pas.',
    on: 'le',
    dayOf: (label: string) => `${label} : jour du prélèvement`,
    monthOf: (label: string) => `${label} : mois du prochain prélèvement`,
    month: 'Mois',
    left: (n: number) =>
      n === 0
        ? 'Toutes vos charges ont leur date.'
        : `${n === 1 ? '1 charge reste' : `${n} charges restent`} sans date : vos virements n'en dépendent pas.`,
    finish: 'Voir mon mois',
    later: 'Plus tard',
  },

  onboarding: {
    step: (n: number) => `${n} / 2`,
    title1: 'Qui vit dans ce foyer ?',
    intro1:
      'Les prénoms et les revenus nets de chacun. Les parts au prorata se calculent tout de suite.',
    addPerson: 'Ajouter une personne',
    removePerson: (name: string) => `Retirer ${name}`,
    person: (n: number) => `Personne ${n}`,
    firstName: 'Prénom',
    income: 'Revenu net mensuel',
    placeholders: ['Ex. Alex', 'Ex. Sam', 'Ex. Camille', 'Ex. Louis', 'Ex. Robin', 'Ex. Lou'],
    local: 'Tout reste sur cet appareil. Aucun compte à créer.',
    next: 'Continuer',
    import: "J'ai déjà un fichier : importer",
    title2: 'Vos premières charges',
    intro2: 'Cochez, indiquez le montant mensuel et le compte qui paie. Tout reste modifiable.',
    paidFrom: 'Payé depuis :',
    jointAccount: 'Compte joint',
    amountOf: (label: string) => `Montant ${label}`,
    paidFromJoint: 'Payé depuis le joint',
    paidFromMember: (name: string) => `Payé depuis ${name}`,
    onJoint: 'sur le joint',
    finish: 'Voir les virements',
    skip: 'Passer cette étape',
  },

  charges: {
    kicker: 'Charges fixes',
    total: 'Total par mois',
    joint: 'Compte joint',
    accountOf: (name: string) => `Compte de ${name}`,
    add: 'Ajouter',
    perMonth: 'par mois',
    filter: 'Catégorie',
    allCategories: 'Toutes les catégories',
    selection: (count: number, total: string) =>
      `${count === 1 ? '1 charge' : `${count} charges`} · ${total} par mois`,
    noCategory: 'Sans catégorie',
    /** Sans date. */
    every: {
      monthly: 'chaque mois',
      quarterly: 'tous les 3 mois',
      yearly: 'une fois par an',
    } satisfies Record<Frequency, string>,
    everyMonthOn: (day: number) => `le ${nth(day)} de chaque mois`,
    nextOn: (amount: string, day: string) => `${amount} le ${day}`,
    notDated: (amount: string, every: string) => `${amount} ${every}`,
    startsIn: (month: string) => `à partir de ${month}`.replace(/de (?=[ao])/, "d'"),
    becomes: (what: string, month: string) => `${what} dès ${month}`,
    per: { monthly: 'mois', quarterly: 'trimestre', yearly: 'an' } satisfies Record<
      Frequency,
      string
    >,
    deleted: (label: string) => `${label} supprimée`,
    examples: 'Exemples courants',
    addExample: (label: string) => `Ajouter ${label}`,
    empty:
      'Aucune charge. Touchez un exemple ou « Ajouter », puis précisez depuis quel compte elle est payée.',
  },

  form: {
    newTitle: 'Nouvelle charge',
    editTitle: 'Modifier la charge',
    close: 'Fermer',
    amount: 'Montant',
    amountPlaceholder: '0,00 €',
    label: 'Libellé',
    labelPlaceholder: 'Ex. Eau',
    frequency: 'Fréquence',
    frequencies: {
      monthly: 'Mensuelle',
      quarterly: 'Trimestrielle',
      yearly: 'Annuelle',
    } satisfies Record<Frequency, string>,
    paidFrom: 'Payé depuis',
    joint: 'Joint',
    route: 'Duquel de vos comptes ?',
    category: 'Catégorie',
    newCategory: '+ Nouvelle catégorie…',
    newCategoryName: 'Nom de la nouvelle catégorie',
    next: 'Prochain prélèvement',
    pickDate: 'Choisir une date',
    clearDate: 'Retirer la date',
    noDate:
      "Facultatif. Sans date, la charge compte dans vos virements, mais n'apparaît pas au bon jour du mois.",
    thenMonthly: (day: number) => `Puis le ${nth(day)} de chaque mois.`,
    thenQuarterly: (days: readonly string[]) =>
      `Puis ${days.map((d) => `le ${d}`).join(', ')}, et ainsi de suite.`,
    thenYearly: (day: string) => `Puis le ${day} de chaque année.`,
    startsIn: (month: string) => `Comptera dans vos virements dès ${month}.`,
    shortfall: (missing: string) =>
      `La première fois, il manquera ${missing} sur le joint : vos virements n'auront pas eu le temps de tout mettre de côté.`,
    monthlyEquivalent: 'Dans vos virements, chaque mois',
    plannedChange: 'Changement prévu',
    cancelPlanned: 'Annuler ce changement',
    add: 'Ajouter la charge',
    save: 'Enregistrer',
    delete: 'Supprimer la charge',
  },

  terms: {
    titleAmount: (label: string, amount: string) => `${label} passe à ${amount}`,
    title: (label: string) => `${label} change`,
    question: 'À partir de quand ?',
    insteadOf: (amount: string) => `Au lieu de ${amount}. À partir de quand ?`,
    later: 'Plus tard',
    firstMonth: 'Premier mois concerné',
    impact: (month: string) => `Virements vers le joint, dès ${month}`,
    alreadyDone: (name: string, amount: string, month: string) =>
      `${name} a déjà viré ${amount} pour ${month} : ce virement reste marqué comme fait.`,
    nowNote: 'Vos virements de ce mois-ci changent tout de suite.',
    laterNote: (label: string) =>
      `D'ici là, rien ne change pour ${label}, et vos virements ne bougent pas.`,
    confirm: (month: string) => `Changer dès ${month}`,
    cancel: 'Annuler',
    saved: (label: string, month: string) => `${label} changera en ${month}`,
  },

  deletion: {
    title: (label: string) => `Supprimer « ${label} » ?`,
    summary: (amount: string, per: string, account: string) =>
      `${amount} par ${per}, payé depuis ${account}.`,
    jointAccount: 'le compte joint',
    memberAccount: (name: string) => `le compte de ${name}`,
    impact: 'Nouveaux virements vers le joint',
    confirm: 'Supprimer',
    cancel: 'Annuler',
  },

  household: {
    kicker: 'Foyer',
    title: 'Qui compose le foyer',
    hint: 'Revenus nets après impôt, hors primes et 13e mois.',
    firstName: 'Prénom',
    income: 'Revenu net mensuel',
    total: 'Total du foyer',
    add: 'Ajouter une personne',
    full: 'Six personnes au maximum.',
    remove: (name: string) => `Retirer ${name}`,
    removed: (name: string) => `${name} n’est plus dans le foyer`,
    removal: {
      title: (name: string) => `Retirer ${name} du foyer ?`,
      noCharges: 'Aucune charge n’est payée depuis son compte.',
      charges: (n: number) =>
        n === 1
          ? 'La charge payée depuis son compte passe au compte joint.'
          : `Les ${n} charges payées depuis son compte passent au compte joint.`,
      confirm: 'Retirer',
      cancel: 'Annuler',
    },
  },

  settings: {
    kicker: 'Réglages',
    theme: 'Thème',
    themes: { system: 'Système', light: 'Clair', dark: 'Sombre' },
    language: 'Langue',
    organisation: 'Organisation',
    categories: 'Catégories',
    data: 'Données',
    export: 'Exporter',
    exportHint: 'fichier .json',
    import: 'Importer',
    sendTo: 'Envoyer vers…',
    erase: 'Tout effacer',
    about: 'À propos',
    news: 'Nouveautés',
    source: 'Code source',
    licence: 'Licence',
    newTab: '(nouvel onglet)',
    promise: 'Gratuit, sans compte, sans pistage. Vos données restent sur cet appareil.',
    exported: 'Export enregistré',
    withPersonal: {
      title: 'Joindre vos comptes ?',
      text: "L'onglet Comptes ne concerne que vous. Laissez-le de côté si quelqu'un d'autre reçoit ces données.",
      household: 'Le foyer seulement',
      all: 'Le foyer et mes comptes',
      cancel: 'Annuler',
    },
  },

  personal: {
    kicker: 'Mes comptes',
    tabs: { transfers: 'Virements', accounts: 'Comptes', goals: 'Objectifs' },
    setup: {
      title: 'Vos comptes, à vous',
      intro:
        "Combien virer d'un compte à l'autre, et ce qu'il vous reste. Vos charges du foyer sont reprises, rien n'est à ressaisir.",
      who: 'Vous êtes',
      main: 'Le compte qui reçoit votre revenu',
      mainPlaceholder: 'Ex. Boursobank',
      private:
        'Ces comptes restent sur cet appareil. Le récap ne les montre jamais, et un envoi ne les joint que si vous le demandez.',
      start: 'Commencer',
      ownerGone: "La personne à qui sont ces comptes n'est plus dans le foyer.",
      keep: 'Garder ces comptes',
    },
    transfers: {
      from: (name: string) => `À virer depuis ${name}`,
      then: (name: string) => `Puis depuis ${name}`,
      none: 'Aucun virement à faire ce mois-ci.',
      before: (day: string) => `Avant le ${day}.`,
      joint: 'Compte joint',
      share: (due: string, paid: string | null) =>
        paid
          ? `Votre part du foyer, ${due}, moins ${paid} déjà payés de vos comptes.`
          : `Votre part du foyer, ${due}.`,
      direct: (items: readonly string[]) => `Dont ${list.format(items)}, directement.`,
      directItem: (amount: string, name: string) => `${amount} à ${name}`,
      covers: (items: readonly string[]) => `Pour ${list.format(items)}.`,
      received: (amount: string) =>
        `Vous avancez plus que votre part du foyer : ${amount} à recevoir.`,
      left: (name: string) => `Reste sur ${name}`,
      leftHint: (income: string) => `Sur ${income} de revenus, une fois tout payé et viré.`,
      missing: (amount: string, name: string) =>
        `Il manque ${amount} sur ${name} chaque mois. Baissez un virement ou une dépense.`,
      incomeMissing: "Votre revenu n'est pas renseigné : ce qui reste est faux en attendant.",
      fillIncome: 'Renseigner mon revenu',
      parts: {
        household: 'Foyer, votre part',
        spending: 'Dépenses perso',
        savings: 'Épargne',
        investments: 'Placements',
        rest: 'Reste',
      },
    },
    accounts: {
      kinds: { current: 'Compte courant', savings: 'Épargne', investment: 'Placement' },
      main: 'Compte principal',
      left: 'reste par mois',
      gets: 'reçoit par mois',
      empty: 'Aucun mouvement.',
      edit: (name: string) => `Modifier ${name}`,
      income: 'Revenu net',
      incomeFrom: 'repris du foyer',
      received: 'Remboursement du foyer',
      householdCharge: 'charge du foyer',
      toJoint: 'Votre part du foyer',
      toJointHint: 'virement calculé',
      computed: 'Virement calculé',
      from: (name: string) => `depuis ${name}`,
      to: (name: string) => `vers ${name}`,
      otherIncome: 'revenu',
      spending: 'dépense',
      add: 'Ajouter un compte',
      addMove: 'Mouvement',
    },
    accountForm: {
      newTitle: 'Nouveau compte',
      editTitle: 'Modifier le compte',
      name: 'Nom',
      placeholder: 'Ex. Livret A',
      kind: 'Type',
      hints: {
        current: "L'argent y passe : il en part des dépenses ou des virements.",
        savings: 'Ce qui y arrive est mis de côté, pas dépensé.',
        investment: 'PEA, assurance-vie : ce qui y arrive est placé, pas dépensé.',
      },
      kindLocked: 'Ce compte sert déjà : son type ne change plus.',
      main: 'Compte principal : il reçoit le revenu et alimente les autres',
      error: 'Donnez un nom à ce compte',
      add: 'Ajouter le compte',
      save: 'Enregistrer',
      delete: 'Supprimer le compte',
      deleteTitle: (name: string) => `Supprimer « ${name} » ?`,
      deleteText: (moves: number, charges: number) => {
        const parts = [
          moves === 0
            ? ''
            : moves === 1
              ? 'Son mouvement disparaît.'
              : `Ses ${moves} mouvements disparaissent.`,
          charges === 0
            ? ''
            : charges === 1
              ? 'La charge du foyer payée depuis ce compte passe au compte principal.'
              : `Les ${charges} charges du foyer payées depuis ce compte passent au compte principal.`,
        ].filter(Boolean)
        return parts.length > 0 ? parts.join(' ') : 'Aucun mouvement ne passe par ce compte.'
      },
      deleted: (name: string) => `${name} supprimé`,
    },
    moveForm: {
      newTitle: 'Nouveau mouvement',
      editTitle: 'Modifier le mouvement',
      direction: 'Sens',
      directions: { in: 'Revenu', out: 'Dépense', between: 'Virement' },
      placeholder: 'Ex. Mobile',
      error: 'Donnez un nom à ce mouvement',
      from: 'Depuis',
      to: 'Vers',
      day: 'Jour du mois',
      noDay: 'Sans date',
      hints: {
        in: 'En plus du revenu net, déjà repris du foyer.',
        out: 'Une dépense à vous seul. Une charge partagée se saisit dans Charges.',
        current: 'Simple passage entre vos comptes.',
        savings: 'Compté comme épargne, pas comme une dépense.',
        investment: 'Compté comme placement, pas comme une dépense.',
      },
      oneAccount: "Ajoutez d'abord un autre compte.",
      left: (name: string) => `Reste sur ${name}`,
      add: 'Ajouter le mouvement',
      save: 'Enregistrer',
      delete: 'Supprimer le mouvement',
      deleted: (label: string) => `${label} supprimé`,
    },
    goals: {
      of: (target: string, monthly: string, months: number) =>
        `sur ${target}, soit ${monthly} par mois sur ${months} mois`,
      reached: 'Objectif atteint.',
      onTrack: (planned: string, end: string, month: string) =>
        `À ${planned} par mois, l'objectif est tenu : ${end} fin ${month}.`,
      behind: (planned: string, gap: string, pace: string, month: string) =>
        `À ${planned} par mois, il manquera ${gap}. Pour finir à temps : ${pace} par mois jusqu'à fin ${month}.`,
      over: (gap: string) => `Période terminée : il manque ${gap}.`,
      accounts: (names: readonly string[]) => `Compte : ${list.format(names)}.`,
      noAccount: 'Aucun compte ne compte pour cet objectif : modifiez-le pour en choisir un.',
      how: 'Une case se remplit quand le virement du mois est marqué comme viré.',
      cell: (month: string, what: string) => `${month} : ${what}`,
      nothing: 'rien',
      upcoming: 'à venir',
      edit: (name: string) => `Modifier ${name}`,
      fix: 'Corriger un mois',
      fixTitle: 'Ce qui a été mis de côté',
      fixMonth: 'Mois',
      fixAmount: 'Montant',
      fixHint: 'Laissez vide pour reprendre les virements marqués.',
      fixSave: 'Enregistrer',
      cancel: 'Annuler',
      add: 'Ajouter un objectif',
      empty: 'Aucun objectif. Fixez un montant à mettre de côté chaque mois, et suivez-le.',
      needAccount: "Un objectif suit un compte d'épargne ou de placement. Ajoutez-en un d'abord.",
    },
    goalForm: {
      newTitle: 'Nouvel objectif',
      editTitle: "Modifier l'objectif",
      monthly: 'À mettre de côté par mois',
      name: 'Nom',
      placeholder: 'Ex. Épargne de sécurité',
      from: 'De',
      to: 'À',
      accounts: 'Comptes qui comptent',
      total: (total: string, months: number) => `Soit ${total} sur ${months} mois.`,
      errorName: 'Donnez un nom à cet objectif',
      errorPeriod: 'La fin est avant le début',
      errorAccounts: 'Choisissez au moins un compte',
      add: "Ajouter l'objectif",
      save: 'Enregistrer',
      delete: "Supprimer l'objectif",
      deleted: (name: string) => `${name} supprimé`,
    },
  },

  importSheet: {
    title: 'Remplacer vos données ?',
    summary: (date: string, charges: string, names: readonly string[]) =>
      `Exporté le ${date} · ${charges} · ${list.format(names)}`,
    warning:
      "Vos revenus, prénoms, charges et historique actuels seront remplacés par ceux du fichier. C'est définitif.",
    warningDevice:
      "Vos revenus, prénoms, charges et historique actuels seront remplacés par ceux de l'autre appareil. C'est définitif.",
    replace: 'Remplacer',
    exportFirst: "Exporter d'abord mes données",
    cancel: 'Annuler',
    personalReplaced: 'Vos comptes personnels aussi seront remplacés.',
    personalKept: 'Vos comptes personnels restent en place.',
    replaced: 'Données importées',
    errorTitle: 'Import impossible',
    errorKept: "Vos données actuelles n'ont pas été modifiées.",
    another: 'Choisir un autre fichier',
    close: 'Fermer',
  },

  sync: {
    section: 'Autre appareil',
    send: 'Envoyer mes données',
    sendHint: 'code QR animé',
    receive: 'Recevoir des données',
    receiveHint: 'avec la caméra',
    deviceName: 'Autre appareil',
    onboardingReceive: 'Elles sont sur un autre appareil : les recevoir',
    sendTitle: 'Envoyer vers un autre appareil',
    sendSteps: [
      "Sur l'autre appareil, ouvrez Réglages puis « Recevoir des données » (ou l'accueil, au premier lancement).",
      "Visez ce code avec sa caméra jusqu'à la fin : il change tout seul.",
    ],
    preparing: 'Préparation du code…',
    sendFailed:
      'Préparation impossible sur cet appareil. Passez par un fichier : Exporter, puis Importer.',
    qrLabel: (frame: number, count: number) => `Code QR, image ${frame} sur ${count}`,
    frame: (frame: number, count: number) => `Image ${frame} / ${count}`,
    pause: 'Pause',
    resume: 'Reprendre',
    local: "Rien ne passe par internet : le code va directement d'un écran à une caméra.",
    done: 'Terminé',
    personal: 'Joindre mes comptes personnels',
    personalHint: "À cocher seulement si l'autre appareil est à vous.",
    receiveTitle: 'Recevoir depuis un autre appareil',
    receiveSteps:
      "Sur l'autre appareil : Réglages, puis « Envoyer mes données ». Visez son écran, sans couper le code.",
    camera: 'Image de la caméra',
    starting: 'Ouverture de la caméra…',
    aim: "Visez le code de l'autre appareil.",
    progress: (got: number, count: number) => `${got} sur ${count} images reçues`,
    denied:
      "L'accès à la caméra est refusé. Autorisez-le dans les réglages du navigateur, ou passez par un fichier : Exporter, puis Importer.",
    unavailable:
      "La caméra n'est pas utilisable ici. Passez par un fichier : Exporter, puis Importer.",
    invalid: 'Ces données ne viennent pas de Tout Compte Fait, ou elles sont endommagées.',
    newer:
      "L'autre appareil utilise une version plus récente. Mettez celui-ci à jour, puis réessayez.",
    retry: 'Réessayer',
    close: 'Fermer',
  },

  eraseSheet: {
    title: 'Tout effacer ?',
    text: (charges: string) =>
      `Les revenus, les prénoms, l'historique et ${charges} seront supprimés de cet appareil. Rien n'est gardé ailleurs : c'est définitif.`,
    personal: 'Vos comptes personnels aussi.',
    charges: (n: number) =>
      n === 0 ? 'les catégories' : n === 1 ? 'la charge' : `les ${n} charges`,
    confirm: 'Tout effacer',
  },

  recap: {
    open: 'Envoyer le récap',
    title: 'Envoyer le récap',
    heading: (month: string) => `Tout Compte Fait · ${month}`,
    before: (day: string) => `À virer avant le ${day}`,
    line: (name: string, what: string) => `${name} : ${what}`,
    nothing: 'rien à virer',
    onJoint: (amount: string) => `${amount} sur le joint`,
    toPerson: (amount: string, name: string) => `${amount} à ${name}`,
    total: (amount: string) => `Total : ${amount} (charges du joint)`,
    hint: "S'ouvre avec vos applis habituelles : Messages, WhatsApp, e-mail…",
    share: 'Partager…',
    copy: 'Copier le texte',
    copied: 'Texte copié',
    copyFailed: 'Copie impossible : sélectionnez le texte à la main',
  },

  news: {
    title: 'Nouveautés',
    back: 'Retour aux réglages',
  },

  update: {
    available: 'Nouvelle version disponible',
    reload: 'Recharger',
  },

  install: {
    title: "Installer sur l'iPhone",
    intro: 'Hors ligne, en plein écran, comme une vraie app.',
    step1: ['Touchez ', 'Partager', ' dans la barre de Safari'],
    step2: ['Choisissez ', "Sur l'écran d'accueil", ''],
    step3: ['Touchez ', 'Ajouter', ''],
    ok: "J'ai compris",
    never: 'Ne plus afficher',
  },

  categories: {
    title: 'Catégories',
    back: 'Retour aux réglages',
    rename: (name: string) => `Renommer ${name}`,
    renameLabel: (count: number) => `Renommer · ${chargesCount(count)}`,
    newLabel: 'Nouvelle catégorie',
    add: 'Nouvelle catégorie',
    delete: 'Supprimer',
    cancel: 'Annuler',
    save: 'Enregistrer',
    note: 'Supprimer une catégorie ne supprime pas ses charges : elles passent en « Sans catégorie ».',
    duplicate: 'Une catégorie porte déjà ce nom.',
    deleted: (name: string) => `Catégorie « ${name} » supprimée`,
  },
}

export type Messages = typeof fr
