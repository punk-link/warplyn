---
description: "Combine Style Profile, reusable Skills, and passage-specific Editor notes for editorial work you return to."
prev:
  text: "What to expect from Warplyn"
  link: "/what-to-expect"
next:
  text: "Style Profile"
  link: "/style-profile"
---

# Build a personal editorial workflow

After your first revision, keep the instructions you expect to use again. Style Profile guides voice and style, Skills describe recurring tasks, and Editor notes keep guidance beside a particular passage. You choose and update this guidance; Warplyn does not automatically learn your preferences from accepted changes.

## Give the Assistant broader style guidance

Open **Style Profile** from the Article Library utility area. In **Manual rules**, add a preference you want to reuse, such as "Prefer concrete words and direct phrasing. Keep deliberate repetition when it gives a passage rhythm." You can also add selected writing samples in **Writing samples**. Choose **Rebuild profile** after changing samples or guidance to refresh detected characteristics.

Samples help describe your voice; explicit rules state what you want. Neither guarantees that a generated passage will preserve it. Read [Style Profile](style-profile.md) for sample selection, rebuilding, and typography rules.

## Keep a procedure as a Skill

Use [built-in Skills](built-in-skills/index.md) for common tasks. When you repeat a more specific procedure, ask the Assistant to create a reusable *Skill*. For example:

> Create a Skill called Quiet fiction line edit. Tighten Ana's sentences while preserving her point of view, the river setting, and the scene's events. Do not add details. Flag unclear passages instead.

Connect a provider before sending the request. The Assistant may ask for a missing detail. A created *Skill* is available for new requests and has its own local version history. Creating it does not change your *Article*. A Skill supplies instructions, not extra permissions. See [Create and manage Skills](skills.md) to revise, delete, or restore one.

## Put passage-specific guidance beside the text

Select the passage where Ana notices the boat. Choose **Add editor note…**, enter "Do not reveal the passenger's identity" in **Guidance for the Assistant**, and choose **Save note**.

Later, select that passage and ask for a revision. Check **Notes accompanying this request** in the Composer. Attached notes overlapping the selection accompany the operation; unrelated notes stay out. Notes are separate from the prose and excluded from copied and exported text.

If a note shows **Needs reattachment** after edits, attach it to the right passage before relying on it again. Follow [Editor notes](writing-and-articles.md#keep-passage-guidance-in-editor-notes) for those steps.

## Use the guidance together

For the next scene, keep the broader wording preference in Style Profile, reuse the line-edit Skill, and add only the scene-specific note. Select the passage and ask for a focused revision. Review the proposed wording as you did in [your first session](getting-started.md).

The benefit is having the guidance ready for the next Article, rather than rewriting the same instructions each time. Check the result for meaning, voice, and details you want to preserve. Update guidance when it stops fitting your work.

## Add specialized checks when you need them

Once the revision workflow is familiar, try [Fact Check](fact-checking.md), [IT terminology checks](built-in-skills/check-technical-terms.md), or [linked translations](translations.md). These tasks need compatible models. Read their sources and limits, and review each language's writing separately.
