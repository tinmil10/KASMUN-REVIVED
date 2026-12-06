/* The cold open.

   Signal noise, then KASMUN resolves out of it, then REVIVED drives in from
   the left and splits the word in half on its way through.

   The word is the supplied logo itself, not type set in a stand-in face, so
   the letterforms are the real ones. It is painted as a background image,
   which keeps its own two colours, and the red and cyan ghosts behind the
   glitch are the same file used as a mask, so they are the same silhouette
   exactly rather than an approximation of it.

   Deliberately not a client component and deliberately not driven by state:
   it is markup plus keyframes, so it starts on the first paint rather than
   after hydration, and the last frame of the animation hides it for good.
   If the JavaScript never arrives the overlay still clears itself.

   The inline script only marks the document once the intro has played, so a
   second page view in the same tab skips straight to the site. It runs before
   the overlay is parsed, so there is no flash of an intro that is about to be
   hidden. */

const SEEN = `try{var d=document.documentElement;if(sessionStorage.getItem('kasmun:intro')){d.dataset.intro='seen'}else{sessionStorage.setItem('kasmun:intro','1')}}catch(e){}`;

export function Intro() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SEEN }} />
      {/* aria-hidden: a screen reader gets the real page, not a title card. */}
      <div className="intro" aria-hidden="true">
        <div className="intro-noise" />
        <div className="intro-stage">
          {/* Two identical wordmarks, each clipped to one half, so they read
              as one until the moment they come apart. */}
          <span className="intro-word intro-top" />
          <span className="intro-word intro-bottom" />
          {/* Behind the halves, so it is only visible once it has cut through. */}
          <span className="intro-revived">REVIVED</span>
        </div>
      </div>
    </>
  );
}
