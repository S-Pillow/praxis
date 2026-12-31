#!/usr/bin/env python3
"""Optional, read-only UI reference lookup for a coding AI.

Invoked by a skill-aware agent for the user's normal UI request. It neither
edits a project nor installs tools, approves designs, or grants asset rights.
"""
import argparse
import hashlib
import json
import math
from collections import Counter
from pathlib import Path
import re

if __package__:
    from .search_catalog import advisory_context, load_advisory_links, load_catalog, positive_fields, rank_entries, terms
else:
    from search_catalog import advisory_context, load_advisory_links, load_catalog, positive_fields, rank_entries, terms

FILLER = frozenset('''build create make design redesign improve update fix website webapp app
application page pages screen screens interface interfaces ui ux for a an the and to
of that this with using use want need needs me my please modern beautiful professional
clean good great nice looking look new existing current project product responsive
its not our their while where which whose should could would will must every each per several
there here also very just only show clearly quick quicker refine
does did can may might whether how what why when who is are was were been being has have had
they them without never rely relying relies
big
'''.split())
# Two-letter words are mostly noise, but these name what is wanted.
SHORT_TERMS = frozenset({'2d', '3d'})
NOT_3D = ((re.compile(r'\bthree[- ]dimensional\b'), '3d'), (re.compile(r'\bnon[- ]3d\b|\b3d[- ]free\b'), 'without 3d;'),
          (re.compile(r'\b(?:instead of|rather than|skip|omit|leave out|nothing|hates?|dislikes?|zero)(?: (?:the|any|all|in))* 3d\b'), 'without 3d'),
          (re.compile(r"\b3d((?: \w+)?) (?:(?:is|are) (?:not|never)|isn't|aren't) (?:allowed|permitted|wanted|needed|welcome|an option)\b"), r'without 3d\1;'),
          (re.compile(r'\b3d((?: \w+)?) (?:is|are) (?:forbidden|banned|off the table)\b'), r'without 3d\1;'),
          (re.compile(r'\bkeep 3d out\b(?: of \w+)?'), 'without 3d;'))
# "No 3D on the homepage" names where the page is, not a kind of 3D. "No 3D in the charts" does name a kind.
PLACE_3D = re.compile(r'\b(3d(?: \w+)?) (?:on|in|for|at|across|throughout|anywhere)\b(?!(?: \w+){0,2} (?:charts?|graphs?|icons?|logos?|text|lettering)\b)(?: (?!(?:and|or|nor|but|while|because)\b)\w+){0,6}')
NOT_JUST = re.compile(r'^(?:just|merely|simply)\b')
# "No 3D graphics" rules out 3D as a whole; "no 3D charts" rules out only 3D charts.
WHOLE_3D = frozenset('''3d animation animations asset assets content effect effects element elements
graphics model models object objects render renders rendering scene scenes stuff things visuals'''.split())
# Platform context ("a web app") is not topical evidence; platform fit is handled by --platform.
PLATFORM_CONTEXT = frozenset({'web'})
# Words that name an interface feature only in interface context ("help center", "support chat");
# elsewhere they describe a domain ("help-desk", "support agents") or act as verbs.
AMBIGUOUS_TERMS = frozenset({'help', 'support'})
INTERFACE_NOUNS = frozenset('''text texts center centre page pages panel menu link links button buttons
tooltip tooltips widget widgets chat article articles docs documentation section content mechanism
mechanisms interface flow guide guides screen screens icon overlay dialog drawer'''.split())
# Visual-direction intent makes a theme or style reference meaningful in a critique.
VISUAL_DIRECTION_CUES = re.compile(
    r'\b(?:aesthetics?|style|styles|styling|stylistic|themes?|look and feel|visual (?:identity|direction|language|style)|'
    r'identity|brand|branding|mood|art direction|palettes?|colou?r schemes?|typography|typefaces?|fonts?)\b')
# Clearly non-visual work gets no visual recommendation; UI cues always win.
NON_VISUAL_CUES = re.compile(r'\b(?:backend|back-end|serializers?|database|migrations?|schema|endpoints?|'
                             r'cron|sql|server-side|worker|webhooks?)\b')
UI_CUES = re.compile(r'\b(?:ui|ux|interface|page|screen|layout|visual|view|style|theme|colou?rs?|fonts?|'
                     r'typography|button|form|table|dashboard|component|modal|navigation|accessib\w*|'
                     r'keyboard|focus|contrast|responsive|mobile|desktop|onboarding|checkout|landing|'
                     r'website|icon|chart|menu|design|critique|frontend|front-end|display)\b')
ALIASES = {'finance': 'financial', 'fintech': 'financial', 'ecommerce': 'commerce',
           'shop': 'commerce', 'docs': 'documentation', 'a11y': 'accessibility',
           'colour': 'color', 'colours': 'color', 'colors': 'color'}
AUDIT_CUES = frozenset({'accessible', 'accessibility', 'keyboard', 'focus',
                        'contrast', 'navigation', 'mobile', 'touch', 'readability',
                        'readable', 'legibility', 'wcag'})
# Narrow accessibility corrections should not recommend a replacement visual identity.
FOCUSED_ACCESSIBILITY_CUES = frozenset({'keyboard', 'focus', 'wcag', 'accessibility', 'a11y', 'screenreader'})
CORRECTION_CUES = frozenset({'improve', 'fix', 'repair', 'correct', 'ensure', 'check', 'audit', 'make', 'update'})
NEW_DESIGN_CUES = frozenset({'build', 'create', 'redesign', 'new'})
MAKE_NEW = re.compile(r'\bmake\s+(?:a|an|another)\b')
EXPLICIT_STYLE_CUES = frozenset({'palette', 'theme', 'typography', 'font', 'branding', 'rebrand', 'restyle'})
GROUPS = {
    'build': (
        ('direction', ('theme', 'style', 'design_system')),
        ('palette', ('palette',)),
        ('typography', ('font_pairing',)),
    ),
    'critique': (
        ('usability_reference', ('guideline', 'anti_pattern')),
        ('design_reference', ('theme', 'style')),
    ),
    'audit': (('check_reference', ('guideline',)),),
}
# The agent selects a material decision, not another mandatory lookup or mode.
# Resource categories are coarse search scopes, not positive technique labels.
DECISION_TYPES = {
    'direction': ('theme', 'style', 'design_system', 'brand_reference', 'palette', 'font_pairing'),
    'composition': ('template', 'example', 'design_knowledge'),
    'interaction': ('example', 'motion_preset', 'design_knowledge', 'guideline', 'anti_pattern'),
    'motion': ('motion_preset', 'example', 'template', 'design_knowledge', 'guideline'),
    'graphics': ('example', 'template', 'illustration_style', 'design_knowledge'),
    'typography': ('font_pairing', 'font_family', 'example', 'design_knowledge', 'guideline'),
    'data-visualization': ('chart_type', 'example', 'template', 'design_knowledge', 'guideline'),
    'implementation': ('example', 'design_knowledge', 'guideline', 'anti_pattern'),
    'verification': ('guideline', 'anti_pattern', 'design_knowledge'),
    'icons': ('design_knowledge',),
}
# A request to pick a font is answered by fonts, not by a sample that sets type.
# A variable font is a technique, so it does not count as picking one.
FONT_CHOICE = re.compile(r'(?<!variable )(?<!variable-)\b(?:fonts?|typefaces?|font[- ]?pairings?)\b', re.I)
# These two imported inventories contain individual icon references, not design
# techniques. Keep them accessible for icon decisions and direct search.
ICON_PREFIXES = ('uupm:icons:', 'uupm:phosphor-icon:')
DECISION_GENERIC = frozenset(('find', 'example', 'examples', 'template', 'templates',
                              'reference', 'references', 'resource', 'resources',
                              'knowledge', 'guidance', 'technique', 'techniques', 'skills'))
DECISION_IDENTITY = {
    'theme': 'direction', 'style': 'direction', 'design_system': 'direction',
    'brand_reference': 'direction', 'palette': 'palette',
    'font_pairing': 'typography', 'font_family': 'typography',
}
# The agent may also state which form of resource it needs. A form is read from
# the declared type and the shape of the pinned source, never from topical words
# in a name or description, and is not a quality or readiness judgment.
RESOURCE_FORMS = ('guide', 'example', 'template', 'art-direction', 'criteria')
ART_DIRECTION_TYPES = frozenset({'theme', 'style', 'design_system', 'brand_reference', 'illustration_style'})
# A focused accessibility repair may still ask to learn or inspect something,
# but never receives a replacement look or page structure, and receives only
# criteria once the request protects the existing identity.
REPAIR_FORMS = frozenset({'guide', 'example', 'criteria'})
# Extra guidelines must score at least half of the best match to fill the budget.
FILL_MIN_SHARE = 0.5
TOKEN_ROLES = frozenset({
    'Primary', 'Secondary', 'Accent', 'Background', 'Foreground',
    'Card', 'Card Foreground', 'Muted Foreground', 'Border', 'Ring',
    '--color-paper', '--color-ink', '--color-accent', '--color-focus',
    'color.bg', 'color.surface', 'color.fg', 'color.accent', 'color.border',
})


IDENTITY_TYPES = frozenset({'theme', 'style', 'design_system', 'palette', 'font_pairing',
                            'font_family', 'motion_preset'})
NEGATION = re.compile(
    r"\b(?:do not|don't|does not|must not|should not|never|avoid|avoiding|without|no|not)\b"
    r"(?P<scope>[^.;:!?]*?)(?=[.;:!?]|\b(?:but|while|instead|because|prioriti[sz]e)\b"
    # A new explicit affirmative requirement ends the negative scope. Keep
    # the separator unconsumed so later independent prohibitions can match.
    r"|(?:,|\band\b)\s*(?:(?:must|should|needs? to|has to|have to)\s+"
    r"(?!\s*(?:not|never|avoid|avoiding|without)\b)\w|ensure\b)"
    # A comma-delimited affirmative requirement can also end in "required"
    # (e.g. "keyboard navigation and reduced motion required"). Do not
    # interpret an explicitly negated requirement as a positive boundary.
    r"|,\s*(?![^,.;:!?]*\b(?:no|not|never|avoid|avoiding|without)\b)"
    r"(?=[a-z][a-z0-9 -]*\s+required\s*(?:[,.;:!?]|$))"
    # A stated want ("and I need a calm layout") is a new affirmative clause.
    r"|(?:,|\band\b)\s*(?:and\s+)?(?:i|we)\s+(?:want|need|prefer|would like)\s+"
    r"(?!(?:no|not|never|nothing|to avoid|avoid|without)\b)\w"
    # So is an instruction or an accessibility requirement after a comma. A later
    # "or" means the comma separates prohibited items, so the scope continues.
    r"|,\s*(?:(?:use|prefer|show|provide|support|include)\s+(?!(?:no|not)\b)\w"
    r"|(?:responsive|(?:fully )?accessible|keyboard[ -](?:accessible|accessibility|navigation|navigable|operable|support)"
    r"|reduced[ -]motion|high[ -]contrast|screen[ -]reader)\b)(?![^.;:!?]*\bor\b)|$)")
NEGATED_FILLER = frozenset('''use using introduce introducing add adding any change changing
apply applying include including rely relying want new more extra'''.split())
# A generic head noun stands for its modifier: "dark mode" prohibits dark grounds.
GENERIC_HEADS = frozenset({'mode', 'style', 'styles', 'theme', 'themes', 'effect', 'effects', 'look', 'aesthetic'})
PRIORITY_FIRST = {p: re.compile(rf'\b{p}[- ]first\b') for p in ('desktop', 'mobile')}
PRIORITY_MENTIONS = {
    'desktop': re.compile(r'\b(?:desktop|desktops|pcs?|large monitors?|widescreen)\b'),
    'mobile': re.compile(r'\b(?:mobile|phones?|smartphones?|touch|thumb|one hand|one-handed|tablets?)\b'),
}


def norm(term):
    term = {'colour': 'color', 'colours': 'colors'}.get(term, term)
    return term[:-1] if len(term) > 3 and term.endswith('s') and not term.endswith('ss') else term


EXCLUSIVE_RELIANCE = re.compile(r'\b(?:alone|only|solely|exclusively|sole)\b')
EXISTING_REFERENCE = re.compile(r'\b(?:existing|current|established)\b')
LOOK_AND_FEEL = re.compile(r'\blook and feel\b')
CHANGE_VERBS = r'(?:change|changing|alter|altering|modify|modifying|replace|replacing)'
PART_CHANGE = re.compile(rf'^{CHANGE_VERBS}\b')
PART_PRESERVE = re.compile(r'^(?:keep|keeping|preserve|preserving|retain|retaining|maintain|maintaining)\b')
PART_PROHIBIT = re.compile(r'^(?:use|using|introduce|introducing|add|adding|apply|applying|include|including)\b')
NEGATED_CHANGE = re.compile(
    rf"\b(?:without|do not|don't|does not|must not|should not|never|not|avoid|avoiding)\s+{CHANGE_VERBS}\b")


# Technology names are directional, not interchangeable. A family exclusion
# includes its versions; a version exclusion does not exclude another version.
TECHNOLOGY_INDEX = "catalog/relations/technology-requirements.json"
TECHNOLOGY_NAMES = frozenset({"webgl", "webgl1", "webgl2", "javascript", "css", "html", "canvas2d"})
WEBGL_VERSION = re.compile(r"\bwebgl[\s-]*([12])(?:\.0)?\b", re.I)
JS_NAME = re.compile(r"(?<![\w.])js\b", re.I)
CANVAS_NAME = re.compile(r"\bcanvas[\s-]*2d\b", re.I)


def normalize_technology_spelling(text):
    text = WEBGL_VERSION.sub(lambda m: "webgl" + m.group(1), str(text))
    text = JS_NAME.sub("javascript", text)
    return CANVAS_NAME.sub("canvas2d", text)


def technology_names(text):
    return set(terms(normalize_technology_spelling(text))) & TECHNOLOGY_NAMES


def technology_exclusions(signals):
    return {p[0] for p in signals.get("prohibited", ()) if len(p) == 1 and p[0] in TECHNOLOGY_NAMES}


def rules_out_3d(signals):
    return any('3d' in item and set(item) <= WHOLE_3D for item in signals.get('prohibited', ()))


def technology_overlap(excluded, present):
    if excluded & present:
        return True
    if "webgl" in excluded and present & {"webgl1", "webgl2"}:
        return True
    # Generic WebGL evidence has an unspecified version; do not assume it
    # excludes the specifically forbidden version.
    return bool(excluded & {"webgl1", "webgl2"} and "webgl" in present)


def load_technology_requirements(root=None):
    root = Path(root) if root is not None else Path(__file__).resolve().parents[1]
    try:
        data = json.loads((root / TECHNOLOGY_INDEX).read_text(encoding="utf-8"))
        if data.get("version") == 1 and isinstance(data.get("records"), dict):
            return data["records"]
    except (OSError, ValueError, TypeError, AttributeError):
        pass
    return {}


PRACTICAL_ROLE_INDEX = "catalog/relations/practical-roles.json"


def load_practical_roles(root=None):
    root = Path(root) if root is not None else Path(__file__).resolve().parents[1]
    try:
        data = json.loads((root / PRACTICAL_ROLE_INDEX).read_text(encoding="utf-8"))
        if data.get("version") == 1 and isinstance(data.get("records"), dict):
            return data["records"]
    except (OSError, ValueError, TypeError, AttributeError):
        pass
    return {}


def practical_role(entry, roles):
    """Reviewed role of the exact pinned source; absent when not reviewed."""
    item = roles.get(entry.get("catalog_id"))
    if (not isinstance(item, dict) or entry.get("_implementation_path")
            or any(entry.get(a) != item.get(b) for a, b in (
                ("source_repo", "source_repo"), ("source_ref", "source_ref"),
                ("source_path_or_key", "catalog_source_path")))):
        return None
    return {"role": item["role"], "observed": item["observed"]}


def reviewed_technology_presence(entry, requirements):
    """Positive evidence only, bound to the exact reviewed source."""
    item = requirements.get(entry.get("catalog_id"))
    if (not isinstance(item, dict) or entry.get("_implementation_path")
            or entry.get("source_repo") != item.get("source_repo")
            or entry.get("source_ref") != item.get("source_ref")
            or entry.get("source_path_or_key") != item.get("catalog_source_path")
            or entry.get("evidence_status") != "source_inspected"):
        return set()
    known = item.get("technologies_present")
    if not (isinstance(known, list) and known
            and all(isinstance(x, str) and x in TECHNOLOGY_NAMES for x in known)):
        return set()
    return set(known)


def technology_conflict(entry, signals, requirements):
    excluded = technology_exclusions(signals)
    if not excluded:
        return False
    present = technology_names(_positive_text(entry))
    known = reviewed_technology_presence(entry, requirements)
    # A reviewed version can disambiguate a generic WebGL mention.
    if known & {"webgl1", "webgl2"} and "webgl" not in known:
        present.discard("webgl")
    present.update(known)
    return technology_overlap(excluded, present)


def technology_review_context(entry, signals, requirements):
    """Disclose positive evidence and unresolved exclusions, not approval.

    A presence-only record cannot establish absence of another technology,
    even a different renderer version. Only the verified independent path
    returned by scoped_implementation carries explicit exclusion evidence.
    """
    excluded = technology_exclusions(signals)
    if not excluded:
        return {}
    known = reviewed_technology_presence(entry, requirements)
    path = entry.get("_implementation_path")
    verified = excluded & set(path.get("excluded_technologies", ())) if path else set()
    unknown = excluded - verified
    result = {}
    if known or verified:
        result["technology_evidence"] = {
            "observed_present": sorted(known),
            "verified_path_exclusions": sorted(verified),
            "scope": "positive source evidence and explicit independent-path exclusions only; not a complete dependency review"
        }
    if unknown:
        result["technology_unreviewed_for"] = sorted(unknown)
    return result


# "Guidance, not a finished website" declines a kind of deliverable. It is not a
# design prohibition. Limited to the contrastive "not a ..." form: "do not use a
# template", "not a landing page" and "not a dark page" remain prohibitions.
_DELIVERABLE = (r'(?:(?:finished|complete|completed|full|whole|working|live|runnable|final)\s+)*'
                r'(?:website|site|page|app|application|template|example|guide|demo|mockup|prototype|implementation)')
RESOURCE_DISCLAIMER = re.compile(
    rf'\bnot\s+an?\s+{_DELIVERABLE}(?:\s+or\s+(?:an?\s+)?{_DELIVERABLE})*'
    r'(?=\s*(?:[,.;:!?]|$|\b(?:and|but|just|only|because|while)\b))')


def declined_deliverable_terms(text):
    return list(dict.fromkeys(t for m in RESOURCE_DISCLAIMER.finditer(text.lower())
                              for t in terms(m.group(0)) if t not in {'not', 'or'}))


def negation_scopes(text):
    """Split negated phrases into prohibited items and limits on exclusive reliance.

    "Do not use dark mode or glassmorphism" prohibits both items. "Without
    relying on colour alone" limits reliance: colour stays allowed with an
    additional cue. A negated statement about something absent ("no existing
    brand") is neither. A declined deliverable ("not a finished website") is
    not a prohibition either.
    """
    prohibited, reliance = [], []
    text = RESOURCE_DISCLAIMER.sub(';', text.lower())
    for phrase, plain in NOT_3D:
        text = phrase.sub(plain, text)
    if len(re.findall(r'\b3d\b', text)) == 1:  # "a 3D hero, no 3D on the checkout page" wants both
        text = PLACE_3D.sub(r'\1', text)
    for match in NEGATION.finditer(LOOK_AND_FEEL.sub('look_and_feel', normalize_technology_spelling(text.lower()))):
        preserving = False
        for part in re.split(r',|\bor\b|\bnor\b|\band\b', match.group('scope')):
            part = part.strip()
            if PART_PRESERVE.match(part):
                # "avoid glassmorphism and keep the current palette": the rest is not negated.
                break
            if PART_CHANGE.match(part):
                # "without changing its look and feel" protects what follows; it prohibits nothing.
                preserving = True
                continue
            if PART_PROHIBIT.match(part):
                preserving = False
            if preserving or EXISTING_REFERENCE.search(part) or EXCLUSIVE_RELIANCE.match(part):
                # Something absent ("no existing brand") or a stated alternative ("only flat surfaces").
                continue
            words = [t for t in terms(part) if t not in FILLER and t not in NEGATED_FILLER
                     and (len(t) > 2 or t in SHORT_TERMS) and not EXCLUSIVE_RELIANCE.fullmatch(t)]
            if NOT_JUST.match(part):
                # "not just 3D" wants more than 3D; it does not rule 3D out.
                words = [t for t in words if t not in SHORT_TERMS]
            if words:
                (reliance if EXCLUSIVE_RELIANCE.search(part) else prohibited).append(tuple(words))
    return prohibited, reliance


def negated_items(text):
    """Explicitly prohibited items, e.g. "do not use dark mode or glassmorphism"."""
    return negation_scopes(text)[0]


def interface_priority(text):
    """Interface priority is distinct from delivery platform (a web UI may be either)."""
    low = text.lower()
    explicit = [p for p, rx in PRIORITY_FIRST.items() if rx.search(low)]
    if len(explicit) == 1:
        return explicit[0]
    mentioned = [p for p, rx in PRIORITY_MENTIONS.items() if rx.search(low)]
    return mentioned[0] if len(mentioned) == 1 else None


IDENTITY_GROUPS = ('direction', 'palette', 'typography')
# Words naming part of a visual identity, mapped to the build groups they cover.
IDENTITY_OBJECTS = (
    (re.compile(r'\b(?:identity|brand|branding|theme|design[- ]system|tokens|aesthetic|look and feel|look_and_feel|appearance)\b'),
     IDENTITY_GROUPS),
    (re.compile(r'\b(?:style|styling|component library|components)\b'), ('direction',)),
    (re.compile(r'\b(?:palette|colou?rs?)\b'), ('palette',)),
    (re.compile(r'\b(?:fonts?|typography|typefaces?)\b'), ('typography',)),
)
PRESERVE_CUES = re.compile(r'\b(?:keep|keeping|kept|preserve|preserving|preserved|retain|retaining|retained|'
                           r'maintain|maintaining|maintained|'
                           r'reuse|reusing|established|unchanged)\b')
REQUEST_CUES = re.compile(r'\b(?:create|design|choose|pick|propose|suggest|new|redesign|rebrand|restyle|refresh)\b')
CLAUSE_SPLIT = re.compile(r'[.;!?]|\bwhile\b|\bbut\b')
PLATFORM_LABELS = {
    'web': {'web', 'svg'},
    'mobile': {'mobile', 'ios/android/react native', 'native', 'ios', 'android'},
    'desktop': {'desktop'},
}
# Framework labels name code-level guidance, not a delivery platform.
FRAMEWORK_LABELS = {'react/next.js': re.compile(r'\b(?:react|next\.?js)\b'),
                    'react': re.compile(r'\breact\b')}


def identity_groups(text):
    found = set()
    for rx, groups in IDENTITY_OBJECTS:
        if rx.search(text):
            found.update(groups)
    return found


def identity_intent(task, prohibited):
    """Identity groups the task protects or explicitly asks for.

    Protection needs an explicit cue ("keep the current theme", "do not
    introduce new colours"); merely improving an existing UI is not enough.
    """
    preserved, requested = set(), set()
    for clause in CLAUSE_SPLIT.split(LOOK_AND_FEEL.sub('look_and_feel', task.lower())):
        # A cue covers its own part of the clause and uncued neighbours: "keep the palette and
        # choose a new font pairing" preserves the palette but requests typography.
        parts = re.split(r',|\band\b', clause)
        modes = []
        for part in parts:
            cues = part
            for rx, _ in IDENTITY_OBJECTS:
                # "design system" names an object; it is not a request to design.
                cues = rx.sub(' ', cues)
            if PRESERVE_CUES.search(cues) or NEGATED_CHANGE.search(cues):
                modes.append('preserve')
            elif REQUEST_CUES.search(cues) and not NEGATION.search(cues):
                modes.append('request')
            else:
                modes.append(modes[-1] if modes else None)
        first = next((m for m in modes if m), None)
        for part, mode in zip(parts, modes):
            mode = mode or first
            if mode == 'preserve':
                preserved.update(identity_groups(part))
            elif mode == 'request':
                requested.update(identity_groups(part))
    for item in prohibited:
        # "no new colours" protects the palette; "avoid saturated accent colours" constrains a new one.
        text = ' '.join(item)
        remainder = text
        for rx, _ in IDENTITY_OBJECTS:
            remainder = rx.sub(' ', remainder)
        if not remainder.strip():
            preserved.update(identity_groups(text))
    return preserved - requested, requested


def compound_only_terms(task):
    """Hyphenated compounds ("help-desk", "first-run") whose parts occur nowhere else.

    Such parts only count for records containing the whole phrase; interface
    priorities ("desktop-first") are interpreted separately.
    """
    low = str(task).lower().replace('e-commerce', 'ecommerce')
    compounds = [m.group(0) for m in re.finditer(r'\b[a-z0-9]+(?:-[a-z0-9]+)+\b', low)
                 if not any(rx.fullmatch(m.group(0)) for rx in PRIORITY_FIRST.values())]
    standalone = re.sub(r'\b[a-z0-9]+(?:-[a-z0-9]+)+\b', ' ', low)
    elsewhere = set(terms(standalone))
    result = {}
    for compound in compounds:
        parts = tuple(terms(compound.replace('-', ' ')))
        only = frozenset(t for t in parts if t not in elsewhere)
        if only:
            result[' '.join(parts)] = only
    return result


def contextual_ambiguous_terms(task):
    """Ambiguous words that the task uses in an interface sense ("help center")."""
    tokens = re.findall(r'[a-z0-9]+', str(task).lower())
    keep = set()
    for i, token in enumerate(tokens):
        if token in AMBIGUOUS_TERMS:
            neighbours = set(tokens[max(0, i - 1):i]) | set(tokens[i + 1:i + 2])
            if neighbours & (INTERFACE_NOUNS | {'inline', 'contextual', 'onboarding'}):
                keep.add(token)
    return keep


def analyse_task(task):
    prohibited, reliance = negation_scopes(task)
    preserved, requested = identity_intent(task, prohibited)
    return {
        'prohibited': prohibited,
        'reliance': reliance,
        'disclaimed': declined_deliverable_terms(task),
        'priority': interface_priority(task),
        'preserved': preserved,
        'requested': requested,
        'frameworks': frozenset(label for label, rx in FRAMEWORK_LABELS.items() if rx.search(task.lower())),
        'ambiguous_kept': contextual_ambiguous_terms(task),
        'compounds': compound_only_terms(task),
    }


def query_terms(task, signals=None):
    """Avoid inferring a style from generic compliments alone."""
    signals = signals or {}
    text = PRIORITY_FIRST['desktop'].sub('desktop', normalize_technology_spelling(str(task).lower()) if technology_exclusions(signals) else str(task).lower())
    text = re.sub(r'\be-commerce\b', 'ecommerce', text)
    excluded = {t for item in signals.get('prohibited', ()) for t in item}
    excluded |= set(signals.get('disclaimed', ()))
    excluded |= PLATFORM_CONTEXT
    excluded |= AMBIGUOUS_TERMS - set(signals.get('ambiguous_kept', AMBIGUOUS_TERMS))
    found = []
    for term in terms(text):
        if term not in FILLER and (len(term) > 2 or term in SHORT_TERMS) and term not in excluded:
            found.extend(terms(ALIASES.get(term, term)))
    return list(dict.fromkeys(found))


def contextual_fields(signals, words=()):
    """Positive fields, crediting compound-only query parts only where the record has the phrase."""
    compounds = signals.get('compounds') or {}
    alias_terms = set(words) & {'commerce', 'color'}
    if not compounds and not alias_terms:
        return positive_fields

    def fields(entry):
        tokens = positive_fields(entry)
        text = ' ' + ' '.join(terms(_positive_text(entry).replace('-', ' '))) + ' '
        drop = set()
        for phrase, only in compounds.items():
            if f' {phrase} ' not in text:
                drop |= only
        tokens = [t for t in tokens if t not in drop] if drop else tokens
        # Apply only the requested alias families to positive catalog evidence.
        aliases = {'shop': 'commerce', 'ecommerce': 'commerce',
                   'colour': 'color', 'colours': 'color', 'colors': 'color'}
        return [aliases[t] if aliases.get(t) in alias_terms else t for t in tokens]
    return fields


def _positive_text(entry):
    return ' '.join([str(entry.get('original_name', '')), ' '.join(map(str, entry.get('keywords', []))),
                     str(entry.get('description', ''))]).lower()


def _avoid_text(entry):
    return ' '.join(str(c) for c in entry.get('compatibility_restrictions', [])
                    if str(c).lower().startswith('avoid')).lower()


def conflicts_with_task(entry, signals, focused=False, technology_requirements=None):
    """Explicit conflicts only: the record advocates what the task rules out."""
    priority = signals.get('priority')
    if priority:
        other = 'mobile' if priority == 'desktop' else 'desktop'
        name_terms = set(terms(entry.get('original_name', '')))
        if (PRIORITY_FIRST[other].search(_positive_text(entry)) or other in name_terms
                or PRIORITY_FIRST[priority].search(_avoid_text(entry))):
            return True
    # A focused example/technique should not advocate a prohibited effect.
    # Do not treat a verification guideline's warning as advocacy.
    technique_types = {'template', 'example', 'design_knowledge', 'illustration_style',
                       'chart_type', 'brand_reference'}
    if (entry.get('entry_type') in IDENTITY_TYPES or
            (focused and entry.get('entry_type') in technique_types)) and signals.get('prohibited'):
        if technology_conflict(entry, signals, technology_requirements or {}):
            return True
        present = {norm(t) for t in terms(_positive_text(entry))}
        # Most 3D samples describe their subject, not the word "3D". Reviewed WebGL use
        # stands in for it: a missed flat shader costs less than an unwanted 3D scene.
        if rules_out_3d(signals) and ('3d' in present or any(
                t.startswith('webgl') for t in reviewed_technology_presence(entry, technology_requirements or {}))):
            return True
        for item in signals['prohibited']:
            if len(item) == 1 and item[0] in TECHNOLOGY_NAMES:
                continue  # handled by version-aware technology evidence
            needed = [norm(t) for t in item if not (len(item) > 1 and t in GENERIC_HEADS)]
            if needed and all(t in present for t in needed):
                return True
    return False


def needs_unknown_framework(entry, frameworks):
    """Framework-specific guidance applies only to a framework the task names."""
    labels = {str(p).casefold() for p in entry.get('platforms', [])} & FRAMEWORK_LABELS.keys()
    return bool(labels) and not labels & frameworks


def compatible(entry, platform, priority=None, frameworks=frozenset()):
    """Delivery-platform fit; source labels such as "iOS/Android/React Native"
    are normalized. A mobile-priority web interface may use mobile guidance."""
    if not platform:
        return True
    platforms = {str(p).casefold() for p in entry.get('platforms', [])}
    # Missing platform metadata still requires the AI to check real fit.
    if not platforms or 'all' in platforms or platform in platforms:
        return True
    if platforms & PLATFORM_LABELS[platform]:
        return True
    if platform == 'web' and platforms & frameworks:
        return True
    return platform == 'web' and priority == 'mobile' and 'mobile' in platforms


def exact_tokens(entry, max_items=10):
    """Copy a few exact color-role values, never synthesize code or media."""
    tree = entry.get('design_tokens')
    if not isinstance(tree, dict):
        return {}
    flat = {}

    def descend(data, prefix='', depth=0):
        if depth > 5:
            return
        for key, value in data.items():
            name = f'{prefix}.{key}' if prefix else str(key)
            if isinstance(value, dict):
                descend(value, name, depth + 1)
            elif isinstance(value, (str, int, float)) and not isinstance(value, bool):
                if len(str(value)) <= 180:
                    flat[name] = value

    descend(tree)
    selected = {k: v for k, v in flat.items() if k in TOKEN_ROLES}
    return dict(list(selected.items())[:max_items])


def reference(role, entry, score):
    result = {
        'role': role,
        'catalog_id': entry['catalog_id'],
        'entry_type': entry['entry_type'],
        'original_name': entry['original_name'],
        'description': entry.get('description', ''),
        'source_repo': entry['source_repo'],
        'source_ref': entry['source_ref'],
        'source_url': entry['source_url'],
        'source_path_or_key': entry['source_path_or_key'],
        'evidence_status': entry.get('evidence_status'),
        'redistribution_status': entry.get('redistribution_status'),
        'asset_license_status': entry.get('asset_license_status'),
        'platforms': entry.get('platforms', []),
        'compatibility_restrictions': entry.get('compatibility_restrictions', []),
        'relevance_score': score,
    }
    # Expose an explicitly cleared local resource without altering ranking or upstream identity.
    if entry.get('redistribution_status') == 'approved_for_bundle' and entry.get('preview_reference'):
        result['preview_reference'] = entry['preview_reference']
    token_excerpt = exact_tokens(entry)
    if token_excerpt:
        result['source_tokens_excerpt'] = token_excerpt
    return result


# Another form of a requested word is weaker evidence than the word itself.
WORD_FORM_WEIGHT = 0.5


def word_form(term):
    """Fold plural and third-person endings only ("scrolls" and "scroll")."""
    if len(term) > 4 and term.endswith('ies'):
        return term[:-3] + 'y'
    if len(term) > 4 and term.endswith('ie'):
        return term[:-2] + 'y'
    if len(term) > 4 and term.endswith(('xes', 'shes', 'sses')):
        return term[:-2]
    if len(term) > 3 and term.endswith('s') and not term.endswith('ss'):
        return term[:-1]
    return term


def matched_words(words, tokens):
    """Request words present in a record exactly or as another word form."""
    tokens = set(tokens)
    forms = {word_form(t) for t in tokens} if WORD_FORM_WEIGHT else set()
    return {w for w in words if w in tokens or word_form(w) in forms}


def rank_word_forms(query, entries, limit, fields):
    """The catalog BM25 with additive word-form credit, for focused lookups.

    An exact match scores exactly as in rank_entries, so no record loses score.
    Another form of the word counts only where the exact word is absent, at
    half weight and the lower inverse frequency of the whole word family.
    """
    q = list(dict.fromkeys(terms(query)))
    docs = [Counter(fields(e)) for e in entries]
    if not q or not docs:
        return []
    families = []
    for doc in docs:
        family = Counter()
        for term, count in doc.items():
            family[word_form(term)] += count
        families.append(family)
    exact_df = Counter(t for doc in docs for t in doc)
    family_df = Counter(t for family in families for t in family)
    sizes = [sum(doc.values()) for doc in docs]
    average = sum(sizes) / len(docs)
    k1, b = 1.2, 0.75
    ranked = []
    for entry, doc, family, size in zip(entries, docs, families, sizes):
        score = 0.0
        for term in q:
            tf, df, weight = doc[term], exact_df[term], 1.0
            if not tf:
                tf, df, weight = family[word_form(term)], family_df[word_form(term)], WORD_FORM_WEIGHT
            if not tf:
                continue
            idf = math.log(1 + (len(docs) - df + 0.5) / (df + 0.5))
            score += weight * idf * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * size / (average or 1)))
        if score:
            ranked.append((round(score, 6), entry))
    ranked.sort(key=lambda pair: (-pair[0], pair[1]['catalog_id']))
    return ranked[:max(0, limit)]


# Ordinary subjects a request may name, and the words this catalog files them under.
# Used only to choose a direction, palette and typeface in an ordinary build lookup.
# Every word on the right must be a name or keyword of a direction, palette or font
# record; tests check that. Add a subject here, never a rule for one request.
SUBJECT_WORDS = {subject: tuple(filed.split()) for subjects, filed in (
    ('accountant accounting accountancy bookkeeper tax', 'accounting banking financial'),
    ('architect architecture', 'architecture architect'),
    ('artist exhibition painter sculptor', 'gallery exhibition artistic'),
    ('astronomy astronomer astronaut constellation cosmos observatory planet planetarium rocket spacecraft spaceship stargazing telescope', 'space aerospace orbit sci'),
    ('bakery baker cake pastry', 'bakery cafe culinary artisan'),
    ('colleague coworker', 'collaboration workflow'),
    ('band concert gig musician', 'music gigs entertainment'),
    ('banking loan mortgage', 'banking financial'),
    ('brewery beer pub winery wine vineyard', 'brewery winery wine craft'),
    ('budget spending expense', 'finance financial'),
    ('construction roofer', 'construction contractor'),
    ('charity donation fundraising nonprofit', 'charity'),
    ('child children kid toddler', 'kids playful childcare'),
    ('church mosque synagogue temple parish', 'church religious'),
    ('cinema film movie', 'cinema film cinematic'),
    ('clinic doctor hospital', 'medical clinic patients'),
    ('coffee cafe barista roaster roastery', 'coffee roastery cafe culinary'),
    ('course lesson tutor tuition', 'course learning education'),
    ('dentist dental orthodontist', 'dental clinic medical'),
    ('dog cat pet puppy', 'pet'),
    ('electrician plumber plumbing handyman', 'plumber contractor'),
    ('farm farmer crop livestock', 'farm agriculture'),
    ('fitness gym workout', 'gym fitness'),
    ('florist flower bouquet', 'florist botanical organic'),
    ('football rugby cricket basketball hockey league', 'sports team club'),
    ('game gaming leaderboard', 'game gaming arcade'),
    ('garage mechanic car vehicle', 'automotive car'),
    ('hair hairdresser salon barber beauty', 'beauty spa wellness'),
    ('hotel hostel guesthouse', 'hotel hospitality'),
    ('jewelry jewellery jeweller boutique', 'luxury fashion'),
    ('law lawyer legal solicitor attorney', 'legal authority'),
    ('museum heritage', 'museum gallery'),
    ('news newspaper journalist journalism', 'news journalism'),
    ('notebook', 'notes writing'),
    ('nursery childminder daycare preschool kindergarten', 'childcare daycare kids'),
    ('photographer photography', 'photography photographer portfolio'),
    ('realtor estate landlord', 'estate property'),
    ('recipe cooking cook chef', 'recipe cooking culinary food'),
    ('restaurant bistro diner', 'restaurant culinary food'),
    ('school teacher pupil classroom', 'school educational education'),
    ('solar renewable', 'sustainable climate'),
    ('vocabulary', 'language learning'),
    ('therapist therapy counselling counselor', 'mental calm wellness'),
    ('travel tourism', 'travel tourism'),
    ('vet veterinary veterinarian', 'veterinary clinic'),
    ('wedding bride groom', 'wedding romance'),
    ('yoga pilates', 'yoga wellness'),
    ('zoo wildlife safari aquarium', 'nature organic'),
) for subject in subjects.split()}
# Words with several everyday meanings name a subject only inside a phrase: "outer space"
# is astronomy, while a coworking space, a star rating and a Galaxy phone are not.
SUBJECT_PHRASES = tuple((re.compile(pattern), subject) for pattern, subject in (
    (r'\b(?:night sky|outer space|solar system|milky way|(?:the|distant|spiral) (?:stars|galaxy|galaxies|universe)|star ?(?:flight|field|map|chart)s?'
     r'|space (?:travel|flight|exploration|journey|mission|station|museum|agency|telescope)s?)\b', 'astronomy'),
    (r'\b(?:learn(?:ing)?|teach(?:es|ing)?|practi[cs](?:e|ing)) (?:english|spanish|french|german|italian|japanese|chinese|a language|languages)\b', 'vocabulary'),
    (r'\bnote[- ]taking\b', 'notebook'),
    (r'\bteam (?:plan|work|project)s?\b', 'coworker'),
))
# Verbs, pronouns and page parts that happen to occur in record names. They say
# what a page does, not what it is about, so they do not choose its look.
INCIDENTAL_WORDS = frozenset('''you your yours people person someone anyone everyone site sites work works
working get gets getting let lets able open opens opening through together ask asks give gives take takes
taking put one two few big small large long short easy fast about times time hours price prices pay
progress system plan button buttons call online download show shows know enough line big'''.split())
VERB_OR_THING = re.compile(r"\b(?:to|can|could|and|they|you|we)\s+(book|read|form|watch|note|map)\b")


def named_subject(task, words):
    """Return the main subject a request names, or None.

    That is the first one named, and the last word of a run: the subject of
    "a children's hospital charity with games" is the charity.
    """
    text = re.sub(r"['\u2019]s\b", '', str(task).lower())
    named = {subject for pattern, subject in SUBJECT_PHRASES
             for match in pattern.finditer(text) if set(terms(match.group())) & set(words)}
    for pattern, subject in SUBJECT_PHRASES:
        text = pattern.sub(f' {subject} ' if subject in named else r'\g<0>', text)
    subject = None
    for token in re.findall(r"[a-z0-9]+|[^\sa-z0-9]", text):
        key = next((k for k in (token, word_form(token)) if k in SUBJECT_WORDS), None)
        if key and (token in words or key in words or key in named):
            subject = key
        elif subject:
            break
    return subject


def identity_evidence(entry):
    """What a direction, palette or font record says it is for: name and keywords, not prose."""
    name = entry['original_name']
    if entry.get('entry_type') == 'font_pairing':
        name = re.sub(r'\([^)]*\)', ' ', name)  # typeface names, as in "Space Grotesk"
    return set(terms(name)) | {t for k in entry.get('keywords', []) for t in terms(k)}


def rank_identity(task, words, pool, fields, named):
    """Choose a look by the subject of the request, then by its features.

    A record filed under the subject comes first. Otherwise the ordinary winner
    stays, unless only a stray word chose it. A font also needs its evidence in
    its name or keywords, or on a subject (named=True), because font descriptions praise features
    of any page. No reference is better than one chosen by a stray word.
    """
    words = [w for w in words if w not in SHORT_TERMS]  # 3D is a medium, not a look
    ordinary = rank_entries(' '.join(words), pool, limit=1, fields=fields)
    verbs = set(VERB_OR_THING.findall(str(task).lower()))
    topical = [w for w in words if w not in INCIDENTAL_WORDS and w not in verbs]
    subject = named_subject(task, topical)
    if subject:
        filed = SUBJECT_WORDS[subject]
        wanted = {subject, *filed}
        query = ' '.join(dict.fromkeys([*topical, *filed]))
        for score, entry in rank_entries(query, pool, limit=len(pool), fields=fields):
            if wanted & identity_evidence(entry):
                same = ordinary and ordinary[0][1]['catalog_id'] == entry['catalog_id']
                return ordinary if same else [(score, entry)]

    def supported(entry):
        found = set(topical) & set(fields(entry))
        return bool(found & (identity_evidence(entry) | set(SUBJECT_WORDS)) if named else found)

    if not ordinary or supported(ordinary[0][1]):
        return ordinary
    return rank_entries(' '.join(topical), [e for e in pool if supported(e)], limit=1, fields=fields)


COMPLEMENTARY_DECISIONS = frozenset({"composition", "graphics", "motion", "interaction"})


def complementary_clauses(task, decision, signals, words, limit):
    """Recognize a bounded compound creative request, not a new lookup obligation."""
    if limit != 3 or decision not in COMPLEMENTARY_DECISIONS:
        return []
    if not task or signals["prohibited"] or signals["preserved"]:
        return []
    allowed = set(words)
    clauses = []
    for part in re.split(r"[,;]|\b(?:and|with|where|while)\b", task, flags=re.I):
        q = list(dict.fromkeys(w for w in query_terms(part, signals) if w in allowed))
        if len(q) >= 2:
            clauses.append(q)
    return clauses if len(clauses) >= 2 else []


def complementary_matches(ranked, selected, clauses, pool, fields, words, limit):
    """Fill available slots only with clause or residual lexical evidence.

    All entries come from the original eligible pool. Keep the primary
    shortlist, its order and genuine full-query scores unchanged.
    """
    if not clauses or not ranked or len(selected) >= limit:
        return selected
    chosen = list(selected)
    full_by_id = {entry["catalog_id"]: (score, entry) for score, entry in ranked}
    ids = {entry["catalog_id"] for _, entry in chosen}
    for q in clauses:
        if len(chosen) >= limit:
            break
        local = rank_word_forms(" ".join(q), pool, limit=len(pool), fields=fields)
        if not local:
            continue
        scores = {entry["catalog_id"]: score for score, entry in local}
        best, entry = local[0]
        cid = entry["catalog_id"]
        matched = matched_words(q, fields(entry))
        incumbent = max((scores.get(x, 0) for x in ids), default=0)
        if (cid not in ids and cid in full_by_id and len(matched) >= 2
                and len(matched) >= 0.5 * len(q) and incumbent < 0.5 * best):
            chosen.append(full_by_id[cid])
            ids.add(cid)
    if len(chosen) < limit:
        covered = set().union(*(matched_words(words, fields(entry)) for _, entry in chosen))
        for score, entry in ranked:
            if len(chosen) >= limit or score < ranked[0][0] / 3:
                break
            cid = entry["catalog_id"]
            if cid in ids:
                continue
            matched = matched_words(words, fields(entry))
            if len(matched - covered) >= 2:
                chosen.append((score, entry))
                ids.add(cid)
                covered.update(matched)
    return chosen


IMPLEMENTATION_PATH_INDEX = "catalog/relations/implementation-paths.json"


def load_implementation_paths(root=None):
    """Optional local, versioned first-party evidence; absence is fail-closed."""
    root = Path(root) if root is not None else Path(__file__).resolve().parents[1]
    try:
        data = json.loads((root / IMPLEMENTATION_PATH_INDEX).read_text(encoding="utf-8"))
        if data.get("version") == 1 and isinstance(data.get("records"), dict):
            return data["records"]
    except (OSError, ValueError, TypeError, AttributeError):
        pass
    return {}


def scoped_implementation(entry, signals, decision, mode, links, root=None):
    """Return an independently usable, pinned alternative, never waive a conflict.

    Pilot: exact single-token technology exclusions explicitly reviewed for a
    first-party source. Unknown/mixed exclusions, missing files, changed
    identities and unsupported decision scopes retain the normal exclusion.
    """
    root = Path(root) if root is not None else Path(__file__).resolve().parents[1]
    prohibited = signals.get("prohibited") or []
    if mode != "build" or not prohibited or any(len(p) != 1 for p in prohibited):
        return None
    requested = {p[0] for p in prohibited}
    record = links.get(entry.get("catalog_id"))
    if not isinstance(record, dict):
        return None
    if (entry.get("source_repo") != "S-Pillow/praxis"
            or entry.get("source_repo") != record.get("source_repo")
            or entry.get("source_ref") != record.get("parent_source_ref")
            or entry.get("source_path_or_key") != record.get("parent_source_path")
            or entry.get("entry_type") != "example"
            or entry.get("evidence_status") != "source_inspected"
            or entry.get("redistribution_status") != "reference_only"):
        return None

    def verified(path, digest):
        if (not isinstance(path, str) or
                not re.fullmatch(r"catalog/examples/[a-z0-9-]+\.html", path)
                or not isinstance(digest, str) or not re.fullmatch(r"[0-9a-f]{64}", digest)):
            return False
        try:
            source = root / path
            return (source.resolve().is_relative_to(root.resolve())
                    and hashlib.sha256(source.read_bytes()).hexdigest() == digest)
        except OSError:
            return False

    if not verified(record.get("parent_source_path"), record.get("parent_sha256")):
        return None
    paths = record.get("paths")
    if not isinstance(paths, list):
        return None
    alternatives = []
    for item in paths:
        if not isinstance(item, dict) or item.get("relationship") != "alternative" or item.get("independent") is not True:
            continue
        if item.get("evidence_status") != "source_inspected":
            continue
        def strings(key):
            value = item.get(key)
            return value if isinstance(value, list) and all(isinstance(x, str) and x for x in value) else []
        exclusions = set(strings("supported_exclusions"))
        required = strings("required_technologies")
        keywords = strings("keywords")
        limitations = strings("limitations")
        if (decision not in strings("decisions") or not requested <= exclusions
                or not required or not keywords or not limitations
                or not isinstance(item.get("description"), str) or not item["description"]
                or not isinstance(item.get("path_id"), str) or not item["path_id"]
                or not isinstance(item.get("source_ref"), str)
                or not re.fullmatch(r"[0-9a-f]{40}", item["source_ref"])
                or item.get("source_path") == record["parent_source_path"]
                or not verified(item.get("source_path"), item.get("sha256"))):
            continue
        # Only path-specific positive evidence participates in ranking.
        projected = {**entry, "description": item["description"],
                     "keywords": keywords + required, "source_ref": item["source_ref"],
                     "source_path_or_key": item["source_path"],
                     "source_url": f'https://github.com/{entry["source_repo"]}/blob/{item["source_ref"]}/{item["source_path"]}',
                     "preview_reference": item["source_path"], "related_entry_ids": [],
                     "compatibility_restrictions": list(entry.get("compatibility_restrictions", [])) + limitations,
                     "_implementation_path": {
                         "path_id": item["path_id"], "relationship": "alternative",
                         "parent_source_ref": entry["source_ref"],
                         "parent_source_path": entry["source_path_or_key"],
                         "required_technologies": required,
                         "excluded_technologies": sorted(requested),
                         "source_sha256": item["sha256"],
                         "scope": "Only the pinned independent alternative is suggested; do not use the prohibited renderer or copy the original dual-renderer implementation. Preserve existing project constraints. Not technology approval."
                     }}
        if not conflicts_with_task(projected, signals, focused=True):
            alternatives.append(projected)
    # Do not guess between multiple paths; expand only after evidence and policy review.
    return alternatives[0] if len(alternatives) == 1 else None


def resource_form(entry):
    """Return (form, evidence) from declared type and pinned source shape.

    Records whose source is a data row (product, reasoning or icon tables) have
    no form of their own and return None instead of an invented label.
    """
    kind = entry.get('entry_type')
    path = str(entry.get('source_path_or_key', '')).split('#', 1)[0].casefold()
    if kind in ('guideline', 'anti_pattern'):
        return 'criteria', 'declared guideline or anti-pattern'
    if kind == 'design_knowledge' and path.endswith('.md'):
        if entry.get('specialist_use') in ('audit', 'critique'):
            return 'criteria', 'review document at the pinned source path'
        return 'guide', 'instruction document at the pinned source path'
    if kind == 'example':
        if path.endswith('.html'):
            return 'example', 'HTML source at the pinned source path'
        return 'example', 'example manifest at the pinned source path; open the preview before relying on it as working'
    if kind == 'template':
        if path.endswith('.md'):
            return 'template', 'written template recipe; no standalone implementation verified'
        if path.endswith('.html'):
            return 'template', 'HTML source at the pinned source path'
        return 'template', 'structural pattern row; no implementation'
    if kind in ART_DIRECTION_TYPES:
        return 'art-direction', 'declared visual direction type'
    return None


def decision_references(decision, entries, mode, platform, signals, words, limit, task=None, form=None,
                        advisory_links=None):
    """Rank within one agent-selected decision and/or resource form using existing BM25.

    An explicit form replaces the decision's type scope: it states what kind of
    resource is wanted, and never falls back to another kind.
    """
    words = [word for word in words if word not in DECISION_GENERIC]
    if not words:
        return []
    base_fields = contextual_fields(signals, words)

    def fields(entry):
        # Neither the record type nor a generic inventory tag is evidence of
        # topical fit (e.g. an "example" is not relevant merely by being one).
        return base_fields({**entry, 'entry_type': '',
                            'keywords': [k for k in entry.get('keywords', [])
                                         if str(k).casefold() not in DECISION_GENERIC]})

    choosing_font = (decision == 'typography' and 'typography' not in signals['preserved']
                     and bool(FONT_CHOICE.search(task or '')))
    pool = []
    paths = load_implementation_paths() if signals.get('prohibited') else {}
    requirements = load_technology_requirements() if technology_exclusions(signals) or rules_out_3d(signals) else {}
    for e in entries:
        kind = e.get('entry_type')
        icon = e.get('catalog_id', '').startswith(ICON_PREFIXES)
        if form is not None:
            if (resource_form(e) or (None,))[0] != form:
                continue
        elif kind not in DECISION_TYPES[decision] or icon != (decision == 'icons'):
            continue
        elif choosing_font and kind == 'example':
            continue
        if e.get('evidence_status') != 'source_inspected':
            continue
        if kind in ('guideline', 'anti_pattern'):
            uses = {'audit', 'critique', 'multiple'}
            if mode == 'build':
                uses.add('build')
        else:
            uses = {'build', 'critique', 'multiple'} if mode == 'critique' else {mode, 'multiple'}
        if form is not None:
            # Asking for a form already separates review from build material.
            uses = {'build', 'critique', 'audit', 'multiple'}
        if e.get('specialist_use') not in uses:
            continue
        if DECISION_IDENTITY.get(kind) in signals['preserved']:
            continue
        if needs_unknown_framework(e, signals['frameworks']):
            continue
        if not compatible(e, platform, signals['priority'], signals['frameworks']):
            continue
        if conflicts_with_task(e, signals, focused=True, technology_requirements=requirements):
            e = scoped_implementation(e, signals, decision, mode, paths)
            if e is None:
                continue
        pool.append(e)
    clauses = complementary_clauses(task, decision, signals, words, limit)
    ranked = rank_word_forms(' '.join(words), pool, limit=len(pool) if clauses or form else limit, fields=fields)
    if form is not None and len(set(words)) >= 3:
        # A narrower pool makes one incidental shared word more likely to rank
        # first. Return nothing rather than an unrelated resource of the right form.
        ranked = [(s, e) for s, e in ranked if len(matched_words(words, fields(e))) >= 2]
    if not ranked:
        return []
    primary = [(score, entry) for score, entry in ranked[:limit]
               if score >= FILL_MIN_SHARE * ranked[0][0]]
    matches = complementary_matches(ranked, primary, clauses, pool, fields, words, limit)
    selected = []
    advisory_links = load_advisory_links() if advisory_links is None else advisory_links
    roles = load_practical_roles()
    for score, entry in matches:
        item = reference((decision or 'requested') + '_reference', entry, score)
        # Context for judging a reference; none of it affects selection or order.
        kind = resource_form(entry)
        if kind:
            item['resource_form'] = dict(zip(('form', 'evidence'), kind))
        reviewed = practical_role(entry, roles)
        if reviewed:
            item['practical_role'] = reviewed
        present = matched_words(words, fields(entry))
        item['matched_terms'] = [w for w in words if w in present]
        item.update(technology_review_context(entry, signals, requirements))
        # Additional source context only for focused decisions; retain the
        # ordinary wire contract and expose links when actual metadata exists.
        item['source_license'] = entry.get('source_license')
        item['specialist_use'] = entry.get('specialist_use')
        item['preview_reference'] = entry.get('preview_reference')
        if entry.get('_implementation_path'):
            item['implementation_path'] = entry['_implementation_path']
        if entry.get('related_entry_ids'):
            item['related_entry_ids'] = list(entry['related_entry_ids'])
        advisory = advisory_context(entry, advisory_links)
        if advisory:
            item['advisory_context'] = advisory
        selected.append(item)
    return selected


def start_command(preview):
    """The launcher command for a bundled page. Most pages stay blank when the file is opened directly."""
    name = preview.removeprefix('catalog/examples/').removesuffix('.html').removesuffix('/index')
    return f'python catalog/examples/start.py {name}'


def runnable_samples(task, entries, mode, platform, signals, words, limit=2):
    """Name bundled working samples beside an unfocused build shortlist.

    An unfocused lookup spends its references on direction, palette and type.
    Without this list the agent would not learn that a sample exists. Samples
    stay separate, so they never displace or reorder a reference.
    """
    def matching(kinds):
        pool = [e for e in entries
                if e.get('entry_type') in kinds
                and e.get('redistribution_status') == 'approved_for_bundle'
                and str(e.get('preview_reference') or '').startswith('catalog/examples/')
                and str(e.get('preview_reference')).endswith('.html')]
        # Advisory links belong to focused lookups, so an ordinary lookup does not read them.
        found = decision_references('graphics', pool, mode, platform, signals, words, 5, task=task, advisory_links={})
        # One shared word is usually incidental, as in "event" for a festival page and an event log.
        return [item for item in found
                if len({word_form(w) for w in item['matched_terms'] if w not in INCIDENTAL_WORDS}) >= 2]

    found = matching(('template', 'example'))[:limit]
    if limit > 1 and not any(item['entry_type'] == 'template' for item in found):
        # A complete page beside a single effect says more than a second effect.
        found = found[:limit - 1] + matching(('template',))[:1]
    return [{**{key: item[key] for key in ('catalog_id', 'entry_type', 'original_name', 'description')},
             'open': item['preview_reference'], 'run': start_command(item['preview_reference']), 'matched_terms': item['matched_terms'],
             **({'practical_role': item['practical_role']} if 'practical_role' in item else {})}
            for item in found]


def preservation_only_style_mentions(task, signals):
    """For focused repair, distinguish protected style nouns from active requests.

    Preserve the ordinary recommendation route and conservative new-design
    guards. A style mention is passive only in an explicit preservation
    segment (or its continuation), and only for protected identity groups.
    """
    if not signals["preserved"] or signals["requested"]:
        return False
    saw_style = False
    for clause in CLAUSE_SPLIT.split(LOOK_AND_FEEL.sub("look_and_feel", task.lower())):
        preserving = False
        # Separate an explicit negated change from the preceding repair action.
        # Keep the negation text intact and do not split unrelated "without" clauses.
        segments = []
        for chunk in re.split(r",|\band\b", clause):
            match = NEGATED_CHANGE.search(chunk)
            if match and chunk[:match.start()].strip():
                segments.extend((chunk[:match.start()], chunk[match.start():]))
            else:
                segments.append(chunk)
        for part in segments:
            words = set(terms(part))
            active = bool(REQUEST_CUES.search(part) or
                          (re.search(r"\b(?:change|alter|modify|replace|adjust|revise|switch)\b", part)
                           and not NEGATED_CHANGE.search(part)))
            # A new repair action does not inherit a prior preservation cue.
            if active or (words & CORRECTION_CUES and not PRESERVE_CUES.search(part)):
                preserving = False
            elif PRESERVE_CUES.search(part) or NEGATED_CHANGE.search(part):
                preserving = True
            if not words & EXPLICIT_STYLE_CUES:
                continue
            saw_style = True
            groups = identity_groups(part)
            if (active or not preserving or not groups
                    or not groups <= signals["preserved"]
                    or words & {"rebrand", "restyle"}):
                return False
    return saw_style


def recommend(task, entries, mode='build', platform=None, limit=3, decision=None, form=None):
    """Return a small topical shortlist, not approved design decisions."""
    if mode not in GROUPS:
        raise ValueError('unsupported mode')
    if decision is not None and decision not in DECISION_TYPES:
        raise ValueError('unsupported decision')
    if form is not None and form not in RESOURCE_FORMS:
        raise ValueError('unsupported resource form')
    if platform not in {None, 'web', 'mobile', 'desktop'}:
        raise ValueError('unsupported platform')
    if not 1 <= limit <= 5:
        raise ValueError('limit must be between 1 and 5')
    signals = analyse_task(task)
    words = query_terms(task, signals)
    lowered = str(task).lower()
    non_visual = bool(NON_VISUAL_CUES.search(lowered) and not UI_CUES.search(lowered))
    if non_visual:
        words = []
    selected = []
    task_words = set(terms(task))
    focused_a11y_fix = bool(
        mode == 'build'
        and task_words.intersection(FOCUSED_ACCESSIBILITY_CUES)
        and task_words.intersection(CORRECTION_CUES)
        and not task_words.intersection(NEW_DESIGN_CUES)
        and not MAKE_NEW.search(lowered)
        and (not task_words.intersection(EXPLICIT_STYLE_CUES)
             or ((decision is not None or form is not None) and preservation_only_style_mentions(task, signals)))
    )
    preserved = signals['preserved']
    visual_direction = mode != 'critique' or bool(VISUAL_DIRECTION_CUES.search(lowered))
    scope = ('non_visual_task' if non_visual
             else 'focused_accessibility_correction' if focused_a11y_fix else 'normal')
    if words and form is not None and (not focused_a11y_fix or form == 'criteria'
                                       or (form in REPAIR_FORMS and not preserved)):
        scope = 'resource_form'
        selected = decision_references(decision, entries, mode, platform, signals, words, limit, task=task, form=form)
    elif words and decision is not None and not focused_a11y_fix:
        scope = 'decision_focused'
        selected = decision_references(decision, entries, mode, platform, signals, words, limit, task=task)
    elif words:
        groups = ([('usability_reference', ('guideline',))] if focused_a11y_fix
                  else list(GROUPS[mode]))
        if mode == 'build' and not focused_a11y_fix and set(words).intersection(AUDIT_CUES):
            # Keep accessibility inside the default three-result budget.
            groups.insert(2, ('usability_reference', ('guideline',)))
        if preserved and not focused_a11y_fix:
            # A protected identity is not replaced; component and usability guidance still applies.
            kept = [g for g in groups if not (
                (g[0] in IDENTITY_GROUPS and g[0] in preserved)
                or (g[0] == 'design_reference' and 'direction' in preserved))]
            if not any(role in IDENTITY_GROUPS or role == 'design_reference' for role, _ in kept):
                scope = 'preserve_identity'
                kept = [g for g in kept if g[0] == 'usability_reference'] or [('usability_reference', ('guideline',))]
            groups = kept
        if not visual_direction:
            # Usability and operational critiques need no replacement-theme reference.
            groups = [g for g in groups if g[0] != 'design_reference']
        # Guideline-only shortlists fill the budget with further strong guidelines.
        fill = (not focused_a11y_fix and len(groups) == 1
                and groups[0][0] in ('usability_reference', 'check_reference'))
        fields = contextual_fields(signals, words)
        requirements = load_technology_requirements() if technology_exclusions(signals) or rules_out_3d(signals) else {}
        for role, types in groups:
            if role == 'usability_reference':
                uses = {'audit', 'critique', 'multiple'}
            elif mode == 'critique':
                uses = {'build', 'critique', 'multiple'}
            else:
                uses = {mode, 'multiple'}
            pool = [e for e in entries
                    if e.get('entry_type') in types
                    and e.get('evidence_status') == 'source_inspected'
                    and e.get('specialist_use') in uses
                    and compatible(e, platform, signals['priority'], signals['frameworks'])
                    and not needs_unknown_framework(e, signals['frameworks'])
                    and not conflicts_with_task(e, signals, technology_requirements=requirements)]
            if mode == 'build' and role in IDENTITY_GROUPS:
                ranked = rank_identity(task, words, pool, fields, named=role == 'typography')
            else:
                ranked = rank_entries(' '.join(words), pool, limit=limit if fill else 1, fields=fields)
            if role == 'design_reference':
                # A visual reference needs more than one incidental word in common with the task.
                ranked = [(s, e) for s, e in ranked if len(set(words) & set(fields(e))) >= 2]
            if ranked:
                top = ranked[0][0]
                for score, entry in ranked:
                    if score >= FILL_MIN_SHARE * top and len(selected) < limit:
                        selected.append(reference(role, entry, score))
            if len(selected) >= limit:
                break
    samples = (runnable_samples(task, entries, mode, platform, signals, words)
               if mode == 'build' and scope == 'normal' and words and not preserved else [])
    return {
        **({'decision': decision} if decision is not None else {}),
        # "applied" is false when a nonvisual task or focused repair takes precedence.
        **({'resource_form': {'requested': form, 'applied': scope == 'resource_form'}} if form is not None else {}),
        'task': task,
        'mode': mode,
        'platform': platform or 'unspecified',
        'catalog_records_searched': len(entries),
        'selection_scope': scope,
        # Compare with each reference's matched_terms to spot incidental matches.
        **({'request_terms': [w for w in words if w not in DECISION_GENERIC]}
           if scope in ('decision_focused', 'resource_form') else {}),
        'task_signals': {
            'interface_priority': signals['priority'],
            'prohibited': [' '.join(item) for item in signals['prohibited']],
            'preserved_identity': [g for g in IDENTITY_GROUPS if g in preserved],
            'requested_identity': [g for g in IDENTITY_GROUPS if g in signals['requested']],
            'not_sole_reliance': [' '.join(item) for item in signals['reliance']],
        },
        'references': selected,
        **({'runnable_samples': samples} if samples else {}),
        'selection_method': 'heuristic text matching; not design or legal approval',
        'use_boundary': (
            'Suggestions are optional and unapproved. Existing project identity, '
            'design system, behavior, and applicable AIPF authorization take priority. '
            'Do not copy third-party fonts, photos, icons, branded assets or code '
            'based on metadata. Confirm source rights and actual access. Inspect '
            'the rendered UI before claiming visual acceptance. This command does '
            'not build, modify, install, deploy, or verify an interface.'
        ),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('task', help='Normal language UI request from user')
    parser.add_argument('--mode', choices=GROUPS, default='build')
    parser.add_argument('--decision', choices=DECISION_TYPES,
                        help='Optional agent-selected focus for the same initial lookup')
    parser.add_argument('--form', choices=RESOURCE_FORMS,
                        help='Optional kind of resource wanted from the same lookup; no other kind is substituted')
    parser.add_argument('--platform', choices=['web', 'mobile', 'desktop'])
    parser.add_argument('--limit', type=int, default=3, help='Maximum results, 1–5')
    args = parser.parse_args()
    if not 1 <= args.limit <= 5:
        parser.error('--limit must be between 1 and 5')
    if not args.task.strip():
        parser.error('task must not be empty')
    entries = load_catalog()
    if not entries:
        # An absent catalog must never look like an empty recommendation.
        parser.exit(1, 'error: catalog entries not found\n')
    print(json.dumps(recommend(args.task, entries, args.mode,
                               args.platform, args.limit, args.decision, args.form), ensure_ascii=True, indent=2))


if __name__ == '__main__':
    main()
