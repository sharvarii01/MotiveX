import type {
  ChatMessage,
  EvidenceItem,
  SuspectDynamicState,
  SuspectProfile,
} from '../../shared/types.js';
import type { GeminiGeneratedPayload } from './geminiClient.js';
import type { StateUpdateResult } from './stateEngine.js';
import type { AnalyzedDetectiveInput } from './toneAnalyzer.js';

interface SimContext {
  profile: SuspectProfile;
  state: SuspectDynamicState;
  stateUpdate: StateUpdateResult;
  analysis: AnalyzedDetectiveInput;
  presentedEvidence?: EvidenceItem;
  history: ChatMessage[];
  message: string;
}

function pickVariant(variants: string[], seed: number): string {
  return variants[Math.abs(seed) % variants.length];
}

function buildSecretRevealText(
  profile: SuspectProfile,
  stateUpdate: StateUpdateResult,
  analysis: AnalyzedDetectiveInput
): GeminiGeneratedPayload | null {
  if (stateUpdate.justConfessed) {
    return {
      dialogue:
        'Stop. Put the folder down... You already have the toxicology curve, the ethics draft, and someone placing my velvet cuff at the decanter. Fine. Yes—I distilled the aconite from the conservatory at 10:25, waited until Julian stepped toward his shelves at 10:52, and turned his mantel clock back to 10:40 so Victor’s shouting match would absorb the blame. Julian was going to hand my entire life’s work to the licensing board at eight in the morning—did you expect me to sit quietly and watch him bury me?',
      internalCue:
        'Her clinical composure fractures cleanly; she folds her hands flat on the table and speaks with chilling precision.',
      memoryNote:
        'Confessed to poisoning Julian’s whiskey decanter with aconite at 10:52 PM and resetting the clock to 10:40 PM.',
    };
  }

  const secret = stateUpdate.newlyRevealedSecrets[0];
  if (!secret) return null;

  switch (secret.id) {
    case 'sec_toby_sketches':
      return {
        dialogue:
          'Okay—okay, please, stop looking at me like that! I—I wasn’t in the study, I swear on my life! I was across the hall in the storage vault at 10:45 because... because last month I sold two uncatalogued sketches from the back drawer. My mother’s oncology bills were crushing us, and I panicked when Julian asked for the autumn inventory—that’s the only reason I was sweating!',
        internalCue:
          'Covers his face with trembling hands, breathing fast as words tumble out.',
        memoryNote:
          'Admitted stealing and selling two minor archive sketches for his mother’s medical bills, placing himself in the storage vault at 10:45 PM.',
      };

    case 'sec_toby_saw_clara':
      return {
        dialogue:
          'Wait—why are you asking me about the east wing again?! Look, I didn’t go into the conservatory, okay? When I was slipping down the corridor around 10:25, I actually had to duck behind the linen alcove because Dr. Thorne came straight out of the Rare Flora Conservatory holding a little dark vial. I—I just figured it was herbal drops for Julian’s migraines, why would I question his doctor?',
        internalCue:
          'Widens his eyes mid-sentence, realizing too late what he just let slip.',
        memoryNote:
          'Accidentally revealed seeing Dr. Clara Thorne exiting the Rare Flora Conservatory at 10:25 PM carrying a dark vial.',
      };

    case 'sec_victor_argument':
      return {
        dialogue:
          'Fine, let’s dispense with your theatrics. Yes, I went into Julian’s study at 10:35—because the sanctimonious hypocrite had a forged provenance dossier ready to ruin my gallery on Monday morning. I shouted at him for seven minutes, slammed his door at 10:42 while his desk clock was still ticking right past 10:40, and went to the terrace for a cigar. He was alive and snarling when I walked out—so stop wasting my time with a rigged clock.',
        internalCue:
          'Leans forward sharply, tapping the table once with crisp defiance.',
        memoryNote:
          'Admitted arguing with Julian from 10:35 to 10:42 PM over a forged provenance file, insisting Julian was alive when he left for the terrace.',
      };

    case 'sec_nadia_trust_cut':
      return {
        dialogue:
          'You want the humiliating truth? Julian called me in before dinner and told me he was cutting me completely out of the Mercer Foundation trust because of my gambling debts! I wrote that note in blind fury, tore it up in his study before 10:30, and ran to the conservatory alcove to cry my eyes out. I hated how cruel he could be—God, I hated it—but he was still my brother, Detective!',
        internalCue:
          'Voice cracks into tears as she grips the edge of her shawl.',
        memoryNote:
          'Confessed writing and tearing the angry trust-fund note before 10:30 PM, then crying in the conservatory alcove.',
      };

    case 'sec_nadia_overheard_ethics':
      return {
        dialogue:
          'Wait... you’re actually listening instead of treating me like a bitter little sister. Earlier today, around four o’clock, I heard Julian screaming on the phone in his study—not at Victor, at Dr. Thorne. He told Clara he refused to sign off on "fabricated trial curves" and that he had an eight a.m. call booked with the medical licensing board. She was terrifyingly quiet when she came to dinner tonight.',
        internalCue:
          'Wipes her eyes and lowers her voice, suddenly remembering the afternoon phone call.',
        memoryNote:
          'Revealed overhearing Julian threaten Dr. Clara Thorne with an 8:00 AM medical licensing board call over fabricated trial curves.',
      };

    case 'sec_marcus_escrow':
      return {
        dialogue:
          'Let’s be precise about exposure, Detective, since you’re waving an audit waiver around. Yes, I stepped into the study at 10:15—forty minutes before Julian died—to replace a draft waiver in his briefcase regarding a temporary $420,000 escrow imbalance. That is a civil compliance matter I intend to discuss strictly with my own counsel, and it has zero causal connection to aconite poisoning.',
        internalCue:
          'Smooths his lapel without blinking, pivoting instantly into damage-control legalese.',
        memoryNote:
          'Admitted entering the study at 10:15 PM to swap an escrow audit waiver in Julian’s briefcase, denying any link to the murder.',
      };

    case 'sec_marcus_ethics_memo':
      return {
        dialogue:
          'Since you’re looking at the broader picture instead of chasing theatrics... Julian did ask my office to prepare a formal compliance memo regarding Dr. Clara Thorne’s neuro-botanical trial irregularities. The draft was saved on his encrypted tablet for transmission at 8:00 AM tomorrow. If anyone at this estate faced imminent, irreversible ruin by sunrise, look at the physician—not a lawyer moving paper at 10:15.',
        internalCue:
          'Steeples his fingers calmly, redirecting the spotlight with surgical poise.',
        memoryNote:
          'Disclosed that Julian had prepared an encrypted medical ethics complaint against Dr. Clara Thorne for 8:00 AM submission.',
      };

    case 'sec_elena_gazebo':
      return {
        dialogue:
          'Thank you... for not treating me like a monster. I wasn’t upstairs practicing violin at ten-fifty. Ten years ago in Prague, before anyone knew my name, I placed a baby daughter for adoption—and someone threatened to sell old letters to the press before my wedding. I slipped down to the garden gazebo in the rain to pay a courier and burn those letters so Julian would never be hurt by a scandal.',
        internalCue:
          'Exhales slowly, shoulders dropping as years of tension give way to quiet honesty.',
        memoryNote:
          'Admitted lying about being upstairs; she actually met a courier in the garden gazebo at 10:50 PM to retrieve private Prague adoption letters.',
      };

    case 'sec_elena_eyewitness':
      return {
        dialogue:
          'Wait—if I tell you the rest, promise you won’t let them twist it. Walking back along the wet path past the tall study window at 10:55, I looked inside because the lamp was still on. Victor Hale was already out on the far terrace smoking—I saw his lighter flare—yet someone else was standing over Julian’s crystal decanter pouring from a tiny dark bottle. All I saw clearly was the sleeve: dark emerald velvet with a heavy silver cuff clasp.',
        internalCue:
          'Clasps her trembling hands together, locking eyes with intense clarity.',
        memoryNote:
          'Gave decisive eyewitness testimony: at 10:55 PM while Victor was on the terrace, she saw someone in a dark velvet sleeve with a silver clasp pouring into Julian’s whiskey decanter.',
      };

    case 'sec_clara_motive':
      return {
        dialogue:
          'So Marcus or Julian’s tablet still held that draft. Very well—I won’t insult your intelligence by pretending Julian and I agreed on the phase-two neuro-botanical curves. He wanted to pause publication and notify the ethics board until a full re-audit cleared, which would have frozen five years of research grants. We had a sharp professional disagreement, Detective, not a murder pact.',
        internalCue:
          'Tightens her jaw for a fraction of a second before restoring an even, clinical tone.',
        memoryNote:
          'Acknowledged the ethics complaint dispute over neuro-botanical trial data while maintaining calm denial of murder.',
      };

    default:
      return null;
  }
}

function handlePresentedEvidence(ctx: SimContext): GeminiGeneratedPayload | null {
  const { profile, presentedEvidence, analysis, state } = ctx;
  if (!presentedEvidence) return null;

  const polite = analysis.tone === 'polite' || analysis.tone === 'empathetic';

  switch (profile.id) {
    case 'toby':
      if (presentedEvidence.id === 'ev_toxicology_report') {
        return {
          dialogue:
            'A-aconite?! Monkshood poison in his whiskey?! Why are you showing me a toxicology report—I don’t know anything about poisons! That’s from the locked conservatory, isn’t it? Only Julian and Dr. Thorne even have keys to that cabinet!',
          internalCue: 'Recoils from the report, voice pitching higher in genuine shock.',
          memoryNote: 'Panicked at the aconite report and noted only Julian and Dr. Thorne held conservatory cabinet keys.',
        };
      }
      if (presentedEvidence.id === 'ev_stopped_clock') {
        return {
          dialogue:
            'Wait, 10:40? I—I don’t know why the clock stopped at 10:40! I heard Victor yelling at Julian around 10:35, maybe... maybe Victor knocked it over? Why are you staring at me like that?',
          internalCue: 'Fidgets with his cufflinks, glancing nervously toward the door.',
          memoryNote: 'Suggested Victor’s 10:35 PM argument might relate to the stopped 10:40 PM clock.',
        };
      }
      return {
        dialogue:
          'I—I don’t know what you expect me to say about that! Why are you showing me this? I barely even knew what half the guests were doing tonight!',
        internalCue: 'Swallows hard and shifts restlessly in his chair.',
        memoryNote: `Reacted nervously when shown ${presentedEvidence.title}.`,
      };

    case 'victor':
      if (presentedEvidence.id === 'ev_toxicology_report') {
        return {
          dialogue:
            'Aconite in his whiskey between 10:55 and 11:05? Congratulations, Detective—that single sheet of paper proves my innocence better than I could. I stormed out of that study at 10:42 onto the terrace, which means whoever tampered with that clock wanted a convenient scapegoat.',
          internalCue: 'Taps the toxicology timing line with two fingers, wearing a razor-thin smirk.',
          memoryNote: 'Used the 10:55–11:05 PM time of death to emphasize someone framed his 10:40 PM departure.',
        };
      }
      if (presentedEvidence.id === 'ev_stopped_clock') {
        return {
          dialogue:
            'A unhooked pendulum at 10:40? How delightfully theatrical. Obviously someone wanted the clock to freeze right near my argument—which tells you the real killer isn’t a loud art dealer, it’s someone calculated enough to stage a timeline.',
          internalCue: 'Scuffs back in his chair with cold amusement.',
          memoryNote: 'Dismissed the 10:40 PM clock as a staged frame targeting his argument.',
        };
      }
      return {
        dialogue:
          'Unless that exhibit places poison in my hand at eleven o’clock, Detective, you’re waving irrelevancies at the wrong man. Try looking at the nervous clerk or Julian’s desperate sister.',
        internalCue: 'Glances at the evidence for two seconds and pushes it back across the desk.',
        memoryNote: `Dismissed ${presentedEvidence.title} and deflected toward Toby and Nadia.`,
      };

    case 'nadia':
      if (presentedEvidence.id === 'ev_toxicology_report') {
        return {
          dialogue:
            'Whiskey... God, he always poured his private reserve right around ten-fifty when everyone left him alone. Who would put poison in the one quiet ritual he had every night? Tell me you don’t think I could poison my own brother!',
          internalCue: 'Presses a trembling hand over her mouth, eyes glistening.',
          memoryNote: 'Confirmed Julian routinely poured his reserve whiskey around 10:50 PM.',
        };
      }
      if (presentedEvidence.id === 'ev_torn_note') {
        return {
          dialogue:
            'I tore that up out of pure heartbreak before half past ten! Yes, I was furious with him—people say horrible things when family shuts the door in their face—but angry ink isn’t murder!',
          internalCue: 'Her shoulders shake as defensiveness collides with grief.',
          memoryNote: 'Admitted tearing the angry note out of hurt, insisting she did not kill Julian.',
        };
      }
      return {
        dialogue:
          'Why are you putting this in front of me right now? Julian is lying cold upstairs and you’re playing parlor tricks with papers!',
        internalCue: 'Turns away sharply, struggling to steady her breathing.',
        memoryNote: `Reacted emotionally when shown ${presentedEvidence.title}.`,
      };

    case 'marcus':
      if (presentedEvidence.id === 'ev_toxicology_report') {
        return {
          dialogue:
            'Notice the medical precision here, Detective: aconite alkaloid—extracted, dissolved in whiskey, and timed alongside a manually stopped clock. That isn’t an impulsive blow from Victor Hale or a tearful outburst from Nadia. Someone understood dosage, timing, and toxicology.',
          internalCue: 'Adjusts his spectacles and taps the forensic summary thoughtfully.',
          memoryNote: 'Highlighted that aconite dosing and clock tampering point toward someone with medical/toxicological precision.',
        };
      }
      return {
        dialogue:
          `Interesting item, Detective, though I’d caution against over-interpreting "${presentedEvidence.title}" out of context. Ask yourself who had both botanical expertise and quiet access after 10:45.`,
        internalCue: 'Keeps his expression smooth and conversational.',
        memoryNote: `Analyzed ${presentedEvidence.title} calmly while steering focus toward botanical expertise.`,
      };

    case 'elena':
      if (presentedEvidence.id === 'ev_muddy_slippers') {
        if (polite || state.trust >= 50) {
          return {
            dialogue:
              'Please... lower your voice. I didn’t stay upstairs the whole time—there’s damp gravel outside the conservatory where I walked briefly for air. I was scared to admit I left my room because everyone would immediately suspect me, and there’s something personal I can’t risk becoming gossip.',
            internalCue: 'Looks down at the slippers, fingers tightening nervously on her skirt.',
            memoryNote: 'Softened slightly over the muddy slippers, admitting she went outside but still protecting her private reason.',
          };
        }
        return {
          dialogue:
            'Maybe there’s mud from earlier before dinner—have you considered that instead of barking accusations at me? I told you I was upstairs, and I don’t owe you an inventory of my shoes!',
          internalCue: 'Stiffens immediately, pulling back behind cold, guarded silence.',
          memoryNote: 'Rejected the muddy slippers confrontation defensively due to harsh questioning.',
        };
      }
      return {
        dialogue:
          'I’ve seen enough tragedy tonight without guessing what that means. If you treat me with basic decency instead of an interrogation lamp, maybe I can actually think clearly.',
        internalCue: 'Avoids direct eye contact, posture rigid.',
        memoryNote: `Remained guarded when presented ${presentedEvidence.title}.`,
      };

    case 'clara':
      if (presentedEvidence.id === 'ev_toxicology_report') {
        return {
          dialogue:
            'Aconite alkaloid is tragically swift if ingested concentrated, and 10:55 to 11:05 certainly invalidates the 10:40 clock. Still, anyone who stepped into the conservatory earlier—Nadia was weeping there, remember—could have read the cabinet labels; a medical degree isn’t required to pour liquid into whiskey.',
          internalCue: 'Studies the toxicology sheet with calm clinical detachment, not a flicker of panic.',
          memoryNote: 'Calmly rationalized the toxicology report and deflected toward Nadia’s presence in the conservatory.',
        };
      }
      if (presentedEvidence.id === 'ev_conservatory_vial') {
        return {
          dialogue:
            'Toby saw me holding a dark glass dropper bottle around ten-twenty-five? Naturally—I’m Julian’s physician, and I brought valerian-chamomile tincture from my apothecary case for his cluster migraines. Poor Toby sees shadows everywhere when he’s anxious about his own mistakes.',
          internalCue: 'Offers a measured, faintly pitying smile, though her fingers tighten slightly on her teacup.',
          memoryNote: 'Explained away the dark vial sighting as migraine tincture and questioned Toby’s reliability.',
        };
      }
      if (presentedEvidence.id === 'ev_elena_eyewitness') {
        return {
          dialogue:
            'A velvet sleeve through a rain-streaked window at night? Visual recall in low tungsten light is notoriously unreliable, especially from someone who already lied about being upstairs all evening. Why trust Elena’s eyes when she won’t even account for her muddy shoes?',
          internalCue: 'Her voice drops half an octave—cool, surgical, and visibly sharper.',
          memoryNote: 'Attacked Elena’s credibility and night-vision reliability when confronted with the velvet cuff testimony.',
        };
      }
      return {
        dialogue:
          `I appreciate thoroughness, Detective, though "${presentedEvidence.title}" hardly alters the clinical timeline. I was brewing tea in the parlor while the rest of this house was nursing grudges.`,
        internalCue: 'Maintains steady composure and smooth posture.',
        memoryNote: `Deflected ${presentedEvidence.title} smoothly while reinforcing her parlor tea alibi.`,
      };
  }

  return null;
}

export function simulateLocalSuspectResponse(ctx: SimContext): GeminiGeneratedPayload {
  const { profile, state, stateUpdate, analysis, history } = ctx;
  const seed = history.length + state.questionCount + ctx.message.length;

  if (stateUpdate.justEndedConversation) {
    const walkoutLines: Record<string, GeminiGeneratedPayload> = {
      victor: {
        dialogue:
          'Enough. I don’t sit in chairs being lectured by someone fishing without a hook. Come back when you understand basic evidence—until then, we’re done.',
        internalCue: 'Stands abruptly, buttoning his tailored jacket with cold disdain.',
        memoryNote: 'Terminated the conversation over repeated unfounded accusations.',
      },
      elena: {
        dialogue:
          'Stop it! You’ve already decided I’m guilty, so nothing I say matters to you. Leave me alone—I’m not speaking another word like this.',
        internalCue: 'Turns sharply toward the window, wrapping her arms tightly around herself.',
        memoryNote: 'Withdrew and refused to continue after confrontational pressure.',
      },
      nadia: {
        dialogue:
          'I can’t—just stop! My brother is dead and you’re tearing my worst moment open like sport. Get out of my way, please, I’m done talking!',
        internalCue: 'Covers her face, sobbing and pulling away from the table.',
        memoryNote: 'Broke down emotionally and tried to end the interview.',
      },
      marcus: {
        dialogue:
          'This line of questioning has crossed from inquiry into harassment. Until you present a formal warrant or subpoena, this interview is concluded.',
        internalCue: 'Closes his leather portfolio with a crisp snap.',
        memoryNote: 'Invoked procedural refusal to end questioning.',
      },
    };
    if (walkoutLines[profile.id]) return walkoutLines[profile.id];
  }

  // Secret reveal or confession takes highest priority
  const secretReply = buildSecretRevealText(profile, stateUpdate, analysis);
  if (secretReply) return secretReply;

  // Evidence presentation reaction takes second priority
  const evidenceReply = handlePresentedEvidence(ctx);
  if (evidenceReply) return evidenceReply;

  const isHostile =
    analysis.tone === 'suspicious' || analysis.tone === 'confrontational';
  const isWarm =
    analysis.tone === 'polite' || analysis.tone === 'empathetic';
  const topic = analysis.topics[0] ?? 'general';

  switch (profile.archetype) {
    case 'NERVOUS': {
      if (topic === 'alibi' || topic === 'conservatory') {
        return {
          dialogue: pickVariant(
            [
              'I—I was downstairs sorting archival crates in my office, mostly, except maybe when I stepped up to check a shelf! Why are you asking me about the east wing specifically? Did someone say they saw me?',
              'Look, I don’t know the exact minute by minute! I was going through catalog cards, and my hands were shaking just hearing Julian and Victor yell down the hall—why wouldn’t anyone look rattled?',
            ],
            seed
          ),
          internalCue: 'Taps his heel rapidly under the chair, glancing at your notepad.',
          memoryNote: 'Stammered through his downstairs office alibi while letting slip he heard shouting in the east wing.',
        };
      }
      if (topic === 'finances' || topic === 'secret') {
        return {
          dialogue:
            'Why are you bringing up money?! I don’t know—Julian paid me fairly, okay, maybe my family had medical bills, everyone has bills! That doesn’t mean I’d ever hurt him—please don’t look at me like I’m hiding a body!',
          internalCue: 'Face flushes crimson as he grips the arms of his chair.',
          memoryNote: 'Became visibly panicked when finances were mentioned, protesting his innocence.',
        };
      }
      if (isHostile) {
        return {
          dialogue:
            'Wait—why are you using that tone with me? I’m trying to remember everything I saw, I swear! When people shout at me my mind just goes blank—I didn’t touch Julian’s drinks!',
          internalCue: 'Shrinks back slightly, blinking rapidly.',
          memoryNote: 'Rattled by suspicious questioning; denied touching Julian’s drinks.',
        };
      }
      return {
        dialogue: pickVariant(
          [
            'I don’t know... I’ve worked for Julian three years, and yes, he could be terrifying when someone disappointed him, especially tonight. I just kept my head down and stayed out of the study.',
            'Why are you asking me? Honestly, Victor sounded furious at 10:35—anyone in the hall could hear it—and Dr. Thorne was walking back and forth looking way calmer than the rest of us.',
          ],
          seed
        ),
        internalCue: 'Rubs the back of his neck nervously while answering.',
        memoryNote: 'Expressed fear of Julian’s temper and noted Victor’s shouting and Clara’s calm demeanor.',
      };
    }

    case 'ARROGANT': {
      if (topic === 'finances' || topic === 'secret') {
        return {
          dialogue:
            'My private gallery accounts are none of your provincial concern, Detective. Unless you have a subpoena or an actual document in hand, I suggest you move on to people with real motives.',
          internalCue: 'Raises one eyebrow coldly and refuses to elaborate.',
          memoryNote: 'Flatly refused to discuss personal finances without documentary proof.',
        };
      }
      if (topic === 'alibi' || topic === 'timeline') {
        return {
          dialogue: pickVariant(
            [
              'Try to keep up: I was on the east terrace smoking a cigar from twenty to eleven past eleven. Catering staff saw me out there—which is more verification than half the liars in this house can manage.',
              'I didn’t linger in Julian’s precious study after dinner. I had a brandy, stepped outside for fresh air, and left the petty family drama to Nadia and that trembling clerk.',
            ],
            seed
          ),
          internalCue: 'Leans back with arms crossed, speaking in clipped, impatient cadence.',
          memoryNote: 'Maintained his terrace cigar alibi while mocking other suspects.',
        };
      }
      if (isHostile) {
        return {
          dialogue:
            'Is that genuinely what passes for interrogation technique? Browbeating the one person in the room who actually has an outdoor witness while Toby sweats through his collar?',
          internalCue: 'Scuffs sharply and challenges your competence outright.',
          memoryNote: 'Challenged the detective’s assumptions aggressively and pointed toward Toby.',
        };
      }
      return {
        dialogue:
          'Julian Mercer made enemies before breakfast every day of his life. If you want the killer, stop staring at blunt loud men like me and ask who benefitted quietly from his silence—start with his sister or his ever-smooth lawyer.',
        internalCue: 'Speaks with cool superiority, gesturing dismissively toward the parlor.',
        memoryNote: 'Shifted suspicion toward Nadia and Marcus with condescending certainty.',
      };
    }

    case 'EMOTIONAL': {
      if (topic === 'victim' || topic === 'relationship') {
        return {
          dialogue: pickVariant(
            [
              'You think it’s simple because you read a case file? Julian could freeze you out with one sentence, and five minutes later remind you of summers when we were kids. Even when I was furious with him tonight, I never stopped hoping he’d finally see me as family!',
              'It hurts—God, it hurts just saying his name in past tense. Everyone thinks I’m just the reckless sister who couldn’t keep up, and now I’ll never even get to finish the fight we started!',
            ],
            seed
          ),
          internalCue: 'Voice trembles with mixed grief and fierce hurt; eyes glisten.',
          memoryNote: 'Gave an emotional account of her complicated, painful bond with Julian.',
        };
      }
      if (isHostile || topic === 'finances') {
        return {
          dialogue:
            'How dare you reduce my brother’s death to a ledger line! Yes, we fought over money—we’ve fought over the trust for years—but accusing me of murdering my own blood is cruel!',
          internalCue: 'Slams her palm lightly on the table, breathing unevenly.',
          memoryNote: 'Became fiercely defensive over family money accusations.',
        };
      }
      if (isWarm) {
        return {
          dialogue:
            'Thank you for actually treating me like a human being instead of a headline. I was crying in the conservatory alcove while the house fell quiet... I only wish I’d walked back to check on him instead of sitting there nursing my pride.',
          internalCue: 'Wipes a tear from her cheek and exhales shakily.',
          memoryNote: 'Opened up slightly to empathy, confirming she cried in the conservatory alcove.',
        };
      }
      return {
        dialogue:
          'Everyone at that table was wearing masks tonight—Victor snarling over business, Marcus whispering behind closed doors. At least my feelings for Julian were real, messy as they were.',
        internalCue: 'Twists a handkerchief tightly between her fingers.',
        memoryNote: 'Contrasted her raw emotions against Victor’s and Marcus’s coldness.',
      };
    }

    case 'MANIPULATIVE': {
      if (topic === 'other_suspect' || topic === 'victim' || topic === 'general') {
        return {
          dialogue: pickVariant(
            [
              'Look at the psychology of the room, Detective, not just the floorboards. Victor Hale was visibly incandescent tonight, and Nadia tore up a threat right inside Julian’s study. As counsel, I’ve watched dozens of disputes turn ugly when pride and inheritance collide.',
              'Let’s apply basic logic here. People don’t murder someone at a small dinner without acute desperation—Victor’s gallery reputation was hanging by a thread, and Julian knew how to twist the knife.',
            ],
            seed
          ),
          internalCue: 'Leans forward smoothly with a calm, persuasive cadence.',
          memoryNote: 'Attempted to steer the detective’s attention toward Victor Hale and Nadia.',
        };
      }
      if (topic === 'alibi' || topic === 'finances' || topic === 'conservatory') {
        return {
          dialogue:
            'I reviewed estate files in the parlor after 10:15—standard fiduciary diligence before a busy Monday. As for client accounts or briefcases, attorney-client privilege governs what sits inside Julian’s correspondence, not idle speculation.',
          internalCue: 'Maintains an unruffled, diplomatic smile while sidestepping specifics.',
          memoryNote: 'Used legal polish and privilege to deflect questions about his 10:15 PM activity.',
        };
      }
      return {
        dialogue:
          'You’re sharp enough to see past theatrical panic, Detective. Don’t confuse Toby’s nerves or Elena’s stiff posture with a premeditated plan—ask who truly faced ruin if Julian woke up tomorrow.',
        internalCue: 'Watches your reaction intently, calibrating every phrase.',
        memoryNote: 'Subtly framed the case around who faced ruin if Julian survived.',
      };
    }

    case 'INNOCENT_SECRETIVE': {
      if (isHostile) {
        return {
          dialogue:
            'You’re twisting every word I say. I already told you—I went upstairs to my suite to practice before the wedding reception stress gave me a headache. Believe what you like.',
          internalCue: 'Folds her hands tightly, shutting her expression down.',
          memoryNote: 'Repeated her upstairs violin alibi coldly under suspicious questioning.',
        };
      }
      if (isWarm) {
        return {
          dialogue: pickVariant(
            [
              'I... appreciate you speaking gently. Julian meant more to me than anyone in this house understood, even if I wasn’t completely open with you earlier about where I walked tonight. Just give me a moment—I’m terrified of dragging private pain into a murder inquiry.',
              'Please don’t assume silence means guilt, Detective. Some secrets aren’t crimes—they’re just things that break people you love if they come out the wrong way.',
            ],
            seed
          ),
          internalCue: 'Her shoulders soften slightly; she hesitates on the edge of speaking openly.',
          memoryNote: 'Responded warmly to empathy, hinting she is protecting a personal secret unrelated to murder.',
        };
      }
      return {
        dialogue:
          'I stayed upstairs in my suite practicing violin after dinner until Toby shouted for help. I barely even spoke to the other guests after dessert—I just wanted a quiet night.',
        internalCue: 'Keeps her posture composed though her fingers tighten around her ring.',
        memoryNote: 'Maintained her initial cover story of practicing violin upstairs.',
      };
    }

    case 'INTELLIGENT_MURDERER': {
      if (topic === 'poison_weapon' || topic === 'conservatory' || topic === 'clock') {
        return {
          dialogue: pickVariant(
            [
              'As a physician, I find the method telling rather than shocking—aconite exists right inside Julian’s botanical collection, and half the guests wandered near the conservatory tonight. The real puzzle is why someone unhooked the mantel clock to fake a 10:40 struggle.',
              'If you’re looking at the conservatory, remember I held a curator pass purely to catalog Julian’s botanical specimens. Anyone genuinely planning a poisoning wouldn’t leave their own professional signature on a cabinet latch—unless they were reckless or desperate.',
            ],
            seed
          ),
          internalCue: 'Speaks with serene clinical poise, meeting your gaze effortlessly.',
          memoryNote: 'Framed the aconite method with detached medical objectivity while concealing her role.',
        };
      }
      if (topic === 'alibi' || topic === 'timeline') {
        return {
          dialogue:
            'I checked Julian’s blood pressure and headache briefly after dinner, reminded him not to mix sedatives with whiskey, and went straight to the parlor by 10:30 to steep chamomile tea. Three people walked past the parlor doorway while I sat reading.',
          internalCue: 'Rests her chin lightly on her fingers, utterly calm and unhurried.',
          memoryNote: 'Reinforced her calm parlor tea alibi and helpful physician persona.',
        };
      }
      if (isHostile && state.presentedEvidenceIds.length >= 2) {
        return {
          dialogue:
            'Be very careful with unfounded leaps, Detective. Circumstance and conjecture do not add up to causation—if you want to accuse a licensed physician of murder, you’ll need undeniable proof linking motive, substance, and placement.',
          internalCue: 'Her tone remains razor-even, though a cold edge enters her eyes.',
          memoryNote: 'Pushed back coolly against accusation, demanding undeniable proof.',
        };
      }
      return {
        dialogue: pickVariant(
          [
            'It’s an awful tragedy, Detective. Julian was brilliant, though notoriously unforgiving when crossed—look at how frayed Victor Hale and Nadia were at dinner. Whatever happened in that study grew out of years of resentment.',
            'Take a breath and look at the emotional volatility in this house tonight. Victor was spoiling for a fight, Nadia was weeping in corners, and poor Toby jumps at his own shadow. Grief makes people erratic.',
          ],
          seed
        ),
        internalCue: 'Offers a steady, sympathetic expression while subtly steering suspicion elsewhere.',
        memoryNote: 'Appeared cooperative and empathetic while directing suspicion toward Victor, Nadia, and Toby.',
      };
    }
  }
}
