const waterContour = "M125 578 C199 596 310 598 377 584 C416 577 428 557 460 551 C516 545 552 552 586 552 C622 550 646 555 683 545 L692 677 L125 677Z";

const ridges = [
  "M130 425 L146 422 157 415 163 416 170 412 178 414 185 411 197 413 204 417 218 418 225 420 242 419 255 414 268 414 278 410 289 408 296 409 301 405 311 406 322 399 334 400 343 397 356 398 370 393 382 395 394 390 406 392 421 387 432 390 446 385 458 390 471 389 485 385 499 387 512 382 528 385 541 382 556 384 570 380 585 383 600 378 620 383 640 379 690 381 L690 597 L130 611Z",
  "M130 457 C169 450 171 457 196 452 C223 448 233 457 253 453 C279 444 300 449 322 441 C343 432 361 439 381 430 C403 426 420 433 445 425 C471 421 487 434 511 426 C541 418 552 429 576 424 C605 415 624 423 650 414 L690 413 L690 600 L130 610Z",
  "M130 515 C161 498 188 507 212 499 C229 489 243 499 263 492 C286 481 306 492 327 479 C344 468 365 479 385 472 C406 463 421 474 442 465 C467 460 478 468 503 463 C527 460 548 473 568 463 C593 450 615 465 639 455 L690 454 L690 608 L130 616Z",
];

const waterStrokes = [
  "M143 603 C158 601 173 604 188 601 M199 606L231 604 M247 600L261 600 M275 605L301 603 M318 600L337 599",
  "M130 615L163 613 M173 612L196 614 M212 618L256 615 M272 612L295 613 M306 616L338 613 M343 610L368 609",
  "M148 625 C168 626 183 622 211 623 M233 627L261 625 M278 624L306 622 M318 626L353 621 M380 618L403 619",
  "M139 637L159 637 M176 633L201 635 M218 634L249 632 M272 638L299 635 M314 631L345 633 M369 630L408 627",
  "M147 648L186 644 M195 649L227 646 M246 643L268 644 M276 651L305 649 M323 644L357 642 M374 645L402 642",
  "M140 661L174 657 M188 658L219 656 M233 662L264 659 M288 657L330 654 M343 660L369 657",
  "M337 594L353 593 M371 590L394 588 M401 586L430 584 M435 579L459 578 M470 575L495 574",
  "M388 602L412 601 M434 594L458 592 M461 585L480 586 M497 580L531 579 M548 580L565 578 M585 579L611 577 M632 575L663 575",
  "M377 617L416 613 M426 607L451 606 M464 601L497 600 M518 591L538 590 M550 590L579 588 M601 589L620 588 M641 590L670 586",
  "M420 625L453 622 M461 617L485 616 M498 610L531 610 M548 608L562 606 M576 603L608 601 M625 603L658 600",
  "M411 639L447 636 M461 631L493 630 M512 624L555 623 M574 617L608 617 M625 617L658 615",
  "M432 651L468 649 M482 644L511 641 M531 642L574 639 M591 633L624 632 M646 634L677 631",
  "M407 665L449 660 M461 660L493 657 M509 656L548 653 M572 654L602 649 M623 648L658 648",
];

export function ShorelineDefs() {
  return <defs>
    <clipPath id="drawing-water"><path d={waterContour} /></clipPath>
    <filter id="drawing-ink-edge" x="-3%" y="-3%" width="106%" height="106%">
      <feTurbulence type="fractalNoise" baseFrequency=".18 .4" numOctaves="2" seed="11" result="edge" />
      <feDisplacementMap in="SourceGraphic" in2="edge" scale=".72" xChannelSelector="R" yChannelSelector="G" />
    </filter>
    <filter id="drawing-paper" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".65 .52" numOctaves="3" seed="19" />
      <feColorMatrix type="matrix" values="0 0 0 0 .16  0 0 0 0 .20  0 0 0 0 .17  .65 0 0 0 -.17" />
    </filter>
    <filter id="drawing-wash" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency=".027 .049" numOctaves="3" seed="23" result="wash" />
      <feColorMatrix in="wash" type="matrix" values="0 0 0 0 .24  0 0 0 0 .28  0 0 0 0 .26  .75 0 0 0 -.29" result="pigment" />
      <feComposite in="pigment" in2="SourceGraphic" operator="in" result="clipped" />
      <feBlend in="SourceGraphic" in2="clipped" mode="multiply" />
    </filter>
    <filter id="drawing-soft-pigment" x="-10%" y="-20%" width="120%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency=".065 .12" numOctaves="2" seed="5" result="edge" />
      <feDisplacementMap in="SourceGraphic" in2="edge" scale="6" xChannelSelector="R" yChannelSelector="G" />
      <feGaussianBlur stdDeviation="1.2" />
    </filter>
    <filter id="drawing-reflection-ink" filterUnits="userSpaceOnUse" x="120" y="535" width="590" height="150">
      <feTurbulence type="fractalNoise" baseFrequency=".024 .28" numOctaves="1" seed="8" result="ripples" />
      <feDisplacementMap in="SourceGraphic" in2="ripples" scale="5.5" xChannelSelector="R" yChannelSelector="G" />
      <feMorphology operator="dilate" radius=".7 .15" />
      <feGaussianBlur stdDeviation="1.1 .12" />
    </filter>
    <pattern id="drawing-reflection-breaks" x="140" y="550" width="73" height="17" patternUnits="userSpaceOnUse">
      <rect width="73" height="17" fill="white" opacity=".3" />
      <path d="M0 1H73 M-9 8L53 7 M17 12L73 11" stroke="white" strokeWidth="3.0" opacity=".8" />
      <path d="M4 4L31 4 M35 16L63 16" stroke="white" strokeWidth="1.1" opacity=".9" />
    </pattern>
    <mask id="drawing-reflection-mask" maskUnits="userSpaceOnUse" x="120" y="535" width="590" height="150" style={{ maskType: "alpha" }}>
      <rect x="120" y="535" width="590" height="150" fill="url(#drawing-reflection-breaks)" />
    </mask>
  </defs>;
}

export function DistantContours() {
  return <g data-drawing-part="distant-contours">
    <rect x="130" y="385" width="560" height="300" fill="#d4c5a1" />
    <g filter="url(#drawing-wash)">
      {ridges.map((path, index) => <path key={path} d={path} fill={["#b3b09c", "#abae9b", "#a8ac96"][index]} opacity={[.8, .48, .42][index]} />)}
    </g>
    <path d="M137 396L154 396L151 402L152 409L148 411L149 416L144 419L143 424L137 425Z" fill="#273a38" />
    <path d="M133 588 Q259 568 361 583 Q398 587 439 560 Q485 545 534 552 Q614 550 688 545 L688 577 Q602 584 533 575 Q453 568 403 594 Q288 614 133 614Z" fill="#677763" opacity=".45" filter="url(#drawing-ink-edge)" />
  </g>;
}

export function WaterWash() {
  return <g data-drawing-part="water-wash" clipPath="url(#drawing-water)">
    <path d={waterContour} fill="#d8cbaa" filter="url(#drawing-wash)" />
    <path d="M126 588 C240 588 312 605 379 584 C413 576 432 558 462 554 L463 578 C431 589 413 589 397 609 C383 626 400 639 370 649 L342 664 L123 672Z" fill="#6f837a" opacity=".33" filter="url(#drawing-soft-pigment)" />
    <path d="M453 556 Q573 545 688 548 L688 598 Q632 590 590 599 Q555 610 515 597 Q477 601 443 583Z" fill="#6d8078" opacity=".36" filter="url(#drawing-soft-pigment)" />
    <path d="M162 608 Q237 595 299 610 T401 610 L385 616 Q322 611 264 619 T133 625Z M482 590 Q562 586 639 596 L684 592 L684 598 Q594 601 567 600 T473 596Z" fill="#d1c7a6" opacity=".45" />
    <g fill="none" strokeLinecap="round" stroke="#d4c8a6" strokeWidth="1.2" opacity=".6" filter="url(#drawing-ink-edge)">
      {waterStrokes.map(d => <path key={d} d={d} />)}
    </g>
    <g fill="none" stroke="#78877b" strokeWidth=".65" opacity=".6">
      <path d="M420 634Q443 630 464 633 M451 636Q470 631 499 634 M535 606Q552 604 570 606 M526 611Q554 614 583 609" />
      <path d="M162 653Q179 649 198 652Q206 655 190 657 M176 660Q204 660 215 655 M454 653Q472 650 490 652 M522 631Q540 628 559 630" />
    </g>
  </g>;
}

export function WaterMarks() {
  const marks = createWaterMarks();
  return <g data-drawing-part="water-marks" clipPath="url(#drawing-water)" filter="url(#drawing-ink-edge)" strokeLinecap="round">
    {Object.entries(marks).map(([tone, strokes]) => <g key={tone} stroke={tone === "dark" ? "#49645e" : "#ded0ac"}>
      {strokes.map((mark, index) => <path key={index} d={`M${mark.x} ${mark.y}h${mark.length}`} strokeWidth={mark.width * 1.25} opacity={Math.min(.8,mark.opacity * 1.5)} />)}
    </g>)}
  </g>;
}

export function RootUndergrowth() {
  return <g data-drawing-part="basal-undergrowth" fill="#3f544a" opacity=".8" filter="url(#drawing-soft-pigment)">
    <path d="M130 591 C135 568 143 554 155 544 L147 576 Q154 555 170 546 L158 578 Q169 555 185 549 L176 577 Q187 562 201 555 L190 581 Q201 559 218 548 L207 579 Q218 553 232 548 L223 581 Q235 556 250 551 L239 584 Q248 561 265 552 L255 582 Q267 557 283 549 L269 582 Q283 557 296 554 L284 585 Q298 562 312 559 L300 583 Q313 561 327 554 L314 583 Q329 564 342 557 L330 584 Q344 566 357 562 L347 585 Q362 566 374 563 L362 587 Q375 575 390 570 L379 593 L130 600Z" />
    <path d="M456 550 Q459 531 473 515 L467 540 Q478 518 492 505 L480 538 Q493 511 507 502 L495 541 Q510 518 523 505 L515 544 Q526 516 540 509 L529 544 Q542 522 554 515 L545 548 Q558 526 571 516 L562 547 Q578 526 590 525 L578 550 Q595 529 608 525 L598 552 L456 557Z" />
    <path d="M609 556 Q616 532 632 518 L619 550 Q633 523 648 515 L637 549 Q650 528 667 521 L654 553 Q670 530 684 519 L676 553 L695 544 L695 563Z" />
  </g>;
}

export function PaperGrain() {
  return <g pointerEvents="none" aria-hidden="true">
    <rect x="140" y="398" width="530" height="265" filter="url(#drawing-paper)" opacity=".83" style={{ mixBlendMode: "multiply" }} />
    <path d="M164 395L224 664 M228 395L297 668 M284 395L348 668 M350 395L415 668 M420 395L481 668 M484 395L548 668 M549 395L617 668 M602 395L670 668" fill="none" stroke="#ddd0ae" strokeWidth=".7" opacity=".25" />
  </g>;
}
import { createWaterMarks } from "./print-marks.mjs";
