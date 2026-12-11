/**
 * The exercise dictionary: every move the app knows, with the equipment it needs and the muscles it works.
 * Names that match a lift in strength.ts are scored on the Body tab; everything else is logged and shown by muscle.
 */
import type { Muscle } from './strength'

export const EQUIPMENT = [
  'bodyweight', 'dumbbell', 'barbell', 'kettlebell', 'band', 'cable', 'machine', 'pullup_bar', 'bench',
  'suspension', 'medicine_ball', 'stability_ball', 'box', 'jump_rope', 'cardio_machine',
] as const
export type Equipment = (typeof EQUIPMENT)[number]

export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  bodyweight: 'No equipment', dumbbell: 'Dumbbells', barbell: 'Barbell', kettlebell: 'Kettlebell', band: 'Bands',
  cable: 'Cable', machine: 'Machines', pullup_bar: 'Pull-up bar', bench: 'Bench', suspension: 'Suspension (TRX)',
  medicine_ball: 'Medicine ball', stability_ball: 'Stability ball', box: 'Box or step', jump_rope: 'Jump rope',
  cardio_machine: 'Cardio machine',
}

export type ExerciseType = 'strength' | 'core' | 'cardio' | 'plyo' | 'mobility'
export const TYPE_LABEL: Record<ExerciseType, string> = {
  strength: 'Strength', core: 'Core', cardio: 'Cardio', plyo: 'Power', mobility: 'Stretch & mobility',
}

/** What you log for each set: weight × reps, reps only, seconds, or minutes. */
export type Tracking = 'weight' | 'reps' | 'time' | 'minutes'

export interface LibraryExercise {
  name: string
  /** Everything it needs. Bodyweight-only moves list just 'bodyweight'. */
  equipment: Equipment[]
  /** Main muscle first. */
  muscles: Muscle[]
  type: ExerciseType
  tracking: Tracking
  /** One-line how-to. */
  cue: string
}

type Row = [name: string, equipment: Equipment[] | Equipment, muscles: Muscle[], type: ExerciseType, tracking: Tracking, cue: string]

const ROWS: Row[] = [
  // ---- No equipment ----------------------------------------------------------------------------
  ['Push-up', 'bodyweight', ['chest', 'triceps', 'shoulders'], 'strength', 'reps', 'Body in one straight line, chest to just above the floor.'],
  ['Knee Push-up', 'bodyweight', ['chest', 'triceps', 'shoulders'], 'strength', 'reps', 'Push-up from the knees; keep hips in line with shoulders.'],
  ['Incline Push-up', 'bodyweight', ['chest', 'triceps', 'shoulders'], 'strength', 'reps', 'Hands on a counter or step; easier than the floor.'],
  ['Decline Push-up', 'bodyweight', ['chest', 'shoulders', 'triceps'], 'strength', 'reps', 'Feet raised on a step; works the upper chest more.'],
  ['Wide Push-up', 'bodyweight', ['chest', 'shoulders'], 'strength', 'reps', 'Hands wider than shoulders, elbows out a little.'],
  ['Diamond Push-up', 'bodyweight', ['triceps', 'chest'], 'strength', 'reps', 'Hands together under the chest, elbows close.'],
  ['Pike Push-up', 'bodyweight', ['shoulders', 'triceps'], 'strength', 'reps', 'Hips high in an upside-down V, lower the head toward the floor.'],
  ['Archer Push-up', 'bodyweight', ['chest', 'triceps', 'shoulders'], 'strength', 'reps', 'Shift weight to one arm while the other stays straight.'],
  ['Handstand Push-up', 'bodyweight', ['shoulders', 'triceps'], 'strength', 'reps', 'Against a wall, lower your head to the floor and press up.'],
  ['Bodyweight Squat', 'bodyweight', ['quads', 'glutes'], 'strength', 'reps', 'Sit back and down until thighs are level, chest up.'],
  ['Jump Squat', 'bodyweight', ['quads', 'glutes', 'calves'], 'plyo', 'reps', 'Squat, then jump; land softly into the next rep.'],
  ['Split Squat', 'bodyweight', ['quads', 'glutes'], 'strength', 'reps', 'Staggered stance, drop the back knee straight down.'],
  ['Lunge', 'bodyweight', ['quads', 'glutes', 'hamstrings'], 'strength', 'reps', 'Step forward, both knees to 90°, push back up.'],
  ['Reverse Lunge', 'bodyweight', ['glutes', 'quads'], 'strength', 'reps', 'Step back instead of forward; easier on the knees.'],
  ['Walking Lunge', 'bodyweight', ['quads', 'glutes', 'hamstrings'], 'strength', 'reps', 'Lunge forward step after step.'],
  ['Side Lunge', 'bodyweight', ['quads', 'glutes'], 'strength', 'reps', 'Step wide, sit into one hip with the other leg straight.'],
  ['Curtsy Lunge', 'bodyweight', ['glutes', 'quads'], 'strength', 'reps', 'Step one leg behind and across the other.'],
  ['Pistol Squat', 'bodyweight', ['quads', 'glutes'], 'strength', 'reps', 'Squat on one leg with the other held out in front.'],
  ['Wall Sit', 'bodyweight', ['quads', 'glutes'], 'strength', 'time', 'Back on the wall, thighs level, hold.'],
  ['Glute Bridge', 'bodyweight', ['glutes', 'hamstrings'], 'strength', 'reps', 'On your back, drive hips up and squeeze at the top.'],
  ['Single-leg Glute Bridge', 'bodyweight', ['glutes', 'hamstrings'], 'strength', 'reps', 'Bridge with one foot down, the other leg up.'],
  ['Donkey Kick', 'bodyweight', ['glutes'], 'strength', 'reps', 'On hands and knees, kick one heel up to the ceiling.'],
  ['Fire Hydrant', 'bodyweight', ['glutes'], 'strength', 'reps', 'On hands and knees, lift a bent knee out to the side.'],
  ['Clamshell', 'bodyweight', ['glutes'], 'strength', 'reps', 'Lying on your side, knees bent, open the top knee.'],
  ['Calf Raise', 'bodyweight', ['calves'], 'strength', 'weight', 'Rise onto your toes, pause, lower slowly. Add weight when it gets easy.'],
  ['Single-leg Calf Raise', 'bodyweight', ['calves'], 'strength', 'reps', 'Calf raise on one foot, holding a wall for balance.'],
  ['Nordic Curl', 'bodyweight', ['hamstrings'], 'strength', 'reps', 'Kneel with heels held down, lower yourself forward slowly.'],
  ['Superman', 'bodyweight', ['lats', 'glutes'], 'core', 'reps', 'Face down, lift arms and legs together, hold a beat.'],
  ['Back Extension', 'bodyweight', ['lats', 'glutes', 'hamstrings'], 'strength', 'reps', 'Hinge at the hips over a bench or roman chair, rise to straight.'],
  ['Bench Dip', ['bodyweight', 'bench'], ['triceps', 'chest'], 'strength', 'reps', 'Hands on a bench behind you, bend the elbows to 90°.'],
  ['Plank', 'bodyweight', ['abs', 'shoulders'], 'core', 'time', 'Forearms down, body straight, squeeze glutes and abs.'],
  ['Side Plank', 'bodyweight', ['abs'], 'core', 'time', 'On one forearm, hips lifted, body in a line.'],
  ['Plank Shoulder Tap', 'bodyweight', ['abs', 'shoulders'], 'core', 'reps', 'High plank, tap each shoulder without rocking the hips.'],
  ['Crunch', 'bodyweight', ['abs'], 'core', 'reps', 'Curl the shoulders off the floor, lower back stays down.'],
  ['Sit-up', 'bodyweight', ['abs'], 'core', 'reps', 'Come all the way up to sitting, lower with control.'],
  ['Bicycle Crunch', 'bodyweight', ['abs'], 'core', 'reps', 'Elbow to opposite knee, alternating.'],
  ['Leg Raise', 'bodyweight', ['abs'], 'core', 'reps', 'On your back, lift straight legs to 90°, lower slowly.'],
  ['Flutter Kicks', 'bodyweight', ['abs'], 'core', 'time', 'Legs low and straight, small fast kicks.'],
  ['Russian Twist', 'bodyweight', ['abs'], 'core', 'reps', 'Lean back, feet up if you can, rotate side to side.'],
  ['Dead Bug', 'bodyweight', ['abs'], 'core', 'reps', 'On your back, lower opposite arm and leg, back pressed down.'],
  ['Bird Dog', 'bodyweight', ['abs', 'lats', 'glutes'], 'core', 'reps', 'On hands and knees, reach opposite arm and leg long.'],
  ['Hollow Hold', 'bodyweight', ['abs'], 'core', 'time', 'Lower back down, arms and legs hovering, hold.'],
  ['V-up', 'bodyweight', ['abs'], 'core', 'reps', 'Lift arms and legs to meet over your hips.'],
  ['Mountain Climber', 'bodyweight', ['abs', 'shoulders', 'quads'], 'cardio', 'time', 'High plank, drive knees to chest quickly.'],
  ['Burpee', 'bodyweight', ['quads', 'chest', 'abs'], 'cardio', 'reps', 'Squat, kick back to plank, push-up, jump up.'],
  ['Jumping Jack', 'bodyweight', ['calves', 'shoulders'], 'cardio', 'time', 'Jump feet wide while arms go overhead.'],
  ['High Knees', 'bodyweight', ['quads', 'abs'], 'cardio', 'time', 'Run in place driving knees to hip height.'],
  ['Butt Kicks', 'bodyweight', ['hamstrings'], 'cardio', 'time', 'Run in place kicking heels to your glutes.'],
  ['Skater Jump', 'bodyweight', ['glutes', 'quads'], 'plyo', 'reps', 'Leap side to side, landing on one leg.'],
  ['Tuck Jump', 'bodyweight', ['quads', 'calves', 'abs'], 'plyo', 'reps', 'Jump and pull both knees to your chest.'],
  ['Broad Jump', 'bodyweight', ['quads', 'glutes'], 'plyo', 'reps', 'Jump forward as far as you can, stick the landing.'],
  ['Bear Crawl', 'bodyweight', ['shoulders', 'abs', 'quads'], 'cardio', 'time', 'On hands and toes, knees just off the floor, crawl.'],
  ['Inchworm', 'bodyweight', ['hamstrings', 'shoulders', 'abs'], 'mobility', 'reps', 'Fold forward, walk hands out to plank and back.'],
  ['Run', 'bodyweight', ['quads', 'calves', 'hamstrings'], 'cardio', 'minutes', 'Easy pace you could talk at, unless the plan says faster.'],
  ['Walk', 'bodyweight', ['calves', 'quads'], 'cardio', 'minutes', 'Brisk walk.'],
  ['Sprint Intervals', 'bodyweight', ['quads', 'hamstrings', 'glutes'], 'cardio', 'minutes', 'Hard 20–30 s sprints with easy walking between.'],
  ['Stair Climb', 'bodyweight', ['quads', 'glutes', 'calves'], 'cardio', 'minutes', 'Climb stairs at a steady pace.'],
  ['Shadow Boxing', 'bodyweight', ['shoulders', 'abs'], 'cardio', 'minutes', 'Punch combinations on light feet.'],
  ['Hip Flexor Stretch', 'bodyweight', ['quads'], 'mobility', 'time', 'Half kneel, tuck hips under, lean forward gently.'],
  ['Hamstring Stretch', 'bodyweight', ['hamstrings'], 'mobility', 'time', 'Leg straight on a step, hinge forward with a flat back.'],
  ['Pigeon Stretch', 'bodyweight', ['glutes'], 'mobility', 'time', 'Front shin across, back leg long, sink the hips.'],
  ['Cat-Cow', 'bodyweight', ['lats', 'abs'], 'mobility', 'reps', 'On hands and knees, round then arch the back slowly.'],
  ['World’s Greatest Stretch', 'bodyweight', ['quads', 'glutes', 'hamstrings'], 'mobility', 'reps', 'Lunge, elbow to instep, rotate the arm to the sky.'],
  ['Child’s Pose', 'bodyweight', ['lats'], 'mobility', 'time', 'Kneel, sit back on heels, reach arms forward.'],
  ['Arm Circles', 'bodyweight', ['shoulders'], 'mobility', 'time', 'Small to big circles, both directions.'],
  ['Deep Squat Hold', 'bodyweight', ['quads', 'glutes'], 'mobility', 'time', 'Sit at the bottom of a squat, heels down, chest up.'],

  // ---- Pull-up bar -----------------------------------------------------------------------------
  ['Pull-up', 'pullup_bar', ['lats', 'biceps', 'forearms'], 'strength', 'reps', 'Palms away, pull until chin clears the bar.'],
  ['Chin-up', 'pullup_bar', ['lats', 'biceps'], 'strength', 'reps', 'Palms facing you, chin over the bar.'],
  ['Negative Pull-up', 'pullup_bar', ['lats', 'biceps'], 'strength', 'reps', 'Jump to the top, lower yourself over 3–5 seconds.'],
  ['Dead Hang', 'pullup_bar', ['forearms', 'lats'], 'strength', 'time', 'Hang with straight arms, shoulders active.'],
  ['Scapular Pull-up', 'pullup_bar', ['lats', 'traps'], 'strength', 'reps', 'Hanging, pull shoulders down without bending the arms.'],
  ['Hanging Knee Raise', 'pullup_bar', ['abs'], 'core', 'reps', 'Hang and pull knees up to the chest.'],
  ['Hanging Leg Raise', 'pullup_bar', ['abs', 'forearms'], 'core', 'reps', 'Hang and lift straight legs to hip height or higher.'],
  ['Toes to Bar', 'pullup_bar', ['abs', 'lats'], 'core', 'reps', 'Hang and touch your toes to the bar.'],
  ['Muscle-up', 'pullup_bar', ['lats', 'chest', 'triceps'], 'strength', 'reps', 'Explosive pull-up that turns over into a dip on top of the bar.'],
  ['Inverted Row', ['bodyweight', 'bench'], ['lats', 'biceps', 'traps'], 'strength', 'reps', 'Under a low bar or sturdy table, pull your chest up to it.'],
  ['Dip', 'bodyweight', ['chest', 'triceps', 'shoulders'], 'strength', 'reps', 'On parallel bars, lower until elbows reach 90°, press up.'],

  // ---- Dumbbells -------------------------------------------------------------------------------
  ['Dumbbell Bench Press', ['dumbbell', 'bench'], ['chest', 'triceps', 'shoulders'], 'strength', 'weight', 'Press both dumbbells up over your chest.'],
  ['Incline Dumbbell Press', ['dumbbell', 'bench'], ['chest', 'shoulders', 'triceps'], 'strength', 'weight', 'Bench at 30–45°, press up and slightly in.'],
  ['Dumbbell Floor Press', 'dumbbell', ['chest', 'triceps'], 'strength', 'weight', 'Bench press lying on the floor; elbows touch down each rep.'],
  ['Dumbbell Fly', ['dumbbell', 'bench'], ['chest'], 'strength', 'weight', 'Arms slightly bent, open wide, squeeze back together.'],
  ['Dumbbell Pullover', ['dumbbell', 'bench'], ['lats', 'chest'], 'strength', 'weight', 'One dumbbell, arms long, lower behind your head and pull back.'],
  ['Dumbbell Shoulder Press', 'dumbbell', ['shoulders', 'triceps'], 'strength', 'weight', 'Press dumbbells overhead from shoulder height.'],
  ['Arnold Press', 'dumbbell', ['shoulders', 'triceps'], 'strength', 'weight', 'Start palms in, rotate out as you press overhead.'],
  ['Lateral Raise', 'dumbbell', ['shoulders'], 'strength', 'weight', 'Raise arms out to the sides to shoulder height.'],
  ['Front Raise', 'dumbbell', ['shoulders'], 'strength', 'weight', 'Raise straight arms in front to shoulder height.'],
  ['Rear Delt Fly', 'dumbbell', ['shoulders', 'traps'], 'strength', 'weight', 'Hinge forward, open arms wide, squeeze shoulder blades.'],
  ['Dumbbell Upright Row', 'dumbbell', ['shoulders', 'traps'], 'strength', 'weight', 'Pull dumbbells up the front of your body to chest height.'],
  ['Dumbbell Shrug', 'dumbbell', ['traps'], 'strength', 'weight', 'Lift shoulders straight up to the ears, pause.'],
  ['Dumbbell Row', ['dumbbell', 'bench'], ['lats', 'biceps', 'traps'], 'strength', 'weight', 'One hand on a bench, pull the dumbbell to your hip.'],
  ['Renegade Row', 'dumbbell', ['lats', 'abs'], 'strength', 'weight', 'High plank on dumbbells, row one side at a time.'],
  ['Chest-supported Row', ['dumbbell', 'bench'], ['lats', 'traps', 'biceps'], 'strength', 'weight', 'Lie face down on an incline bench and row both dumbbells.'],
  ['Dumbbell Curl', 'dumbbell', ['biceps', 'forearms'], 'strength', 'weight', 'Elbows pinned, curl up, lower slowly.'],
  ['Hammer Curl', 'dumbbell', ['biceps', 'forearms'], 'strength', 'weight', 'Palms facing in, curl up.'],
  ['Incline Dumbbell Curl', ['dumbbell', 'bench'], ['biceps'], 'strength', 'weight', 'Lying back on an incline, arms hanging, curl.'],
  ['Concentration Curl', 'dumbbell', ['biceps'], 'strength', 'weight', 'Seated, elbow against inner thigh, curl.'],
  ['Overhead Tricep Extension', 'dumbbell', ['triceps'], 'strength', 'weight', 'One dumbbell overhead in both hands, lower behind the head.'],
  ['Skull Crusher', ['dumbbell', 'bench'], ['triceps'], 'strength', 'weight', 'Lying down, bend only at the elbows to lower toward your forehead.'],
  ['Tricep Kickback', 'dumbbell', ['triceps'], 'strength', 'weight', 'Hinged forward, upper arm still, straighten the elbow back.'],
  ['Wrist Curl', 'dumbbell', ['forearms'], 'strength', 'weight', 'Forearm on your thigh, curl the wrist up.'],
  ['Farmer’s Carry', 'dumbbell', ['forearms', 'traps', 'abs'], 'strength', 'time', 'Heavy dumbbells at your sides, walk tall.'],
  ['Goblet Squat', 'dumbbell', ['quads', 'glutes'], 'strength', 'weight', 'Hold one dumbbell at your chest, squat deep.'],
  ['Dumbbell Squat', 'dumbbell', ['quads', 'glutes'], 'strength', 'weight', 'Dumbbells at your sides, squat.'],
  ['Bulgarian Split Squat', ['dumbbell', 'bench'], ['quads', 'glutes'], 'strength', 'weight', 'Back foot on a bench, lower the back knee.'],
  ['Dumbbell Lunge', 'dumbbell', ['quads', 'glutes'], 'strength', 'weight', 'Lunge holding dumbbells at your sides.'],
  ['Dumbbell Step-up', ['dumbbell', 'box'], ['quads', 'glutes'], 'strength', 'weight', 'Step up onto a box, drive through the front heel.'],
  ['Dumbbell Romanian Deadlift', 'dumbbell', ['hamstrings', 'glutes'], 'strength', 'weight', 'Soft knees, hinge, slide dumbbells down the thighs.'],
  ['Single-leg Romanian Deadlift', 'dumbbell', ['hamstrings', 'glutes'], 'strength', 'weight', 'Hinge on one leg, the other leg reaches back.'],
  ['Dumbbell Hip Thrust', ['dumbbell', 'bench'], ['glutes', 'hamstrings'], 'strength', 'weight', 'Shoulders on a bench, dumbbell on hips, drive up.'],
  ['Dumbbell Calf Raise', 'dumbbell', ['calves'], 'strength', 'weight', 'Calf raise holding dumbbells.'],
  ['Dumbbell Thruster', 'dumbbell', ['quads', 'shoulders', 'glutes'], 'cardio', 'weight', 'Front squat straight into an overhead press.'],
  ['Dumbbell Snatch', 'dumbbell', ['shoulders', 'glutes', 'hamstrings'], 'plyo', 'weight', 'One dumbbell from floor to overhead in one move.'],
  ['Weighted Russian Twist', 'dumbbell', ['abs'], 'core', 'weight', 'Russian twist holding a dumbbell.'],
  ['Dumbbell Side Bend', 'dumbbell', ['abs'], 'core', 'weight', 'One dumbbell at your side, bend sideways and back up.'],

  // ---- Barbell ---------------------------------------------------------------------------------
  ['Bench Press', ['barbell', 'bench'], ['chest', 'triceps', 'shoulders'], 'strength', 'weight', 'Bar to mid-chest, feet planted, press up.'],
  ['Incline Bench Press', ['barbell', 'bench'], ['chest', 'shoulders', 'triceps'], 'strength', 'weight', 'Bench at 30–45°, bar to upper chest.'],
  ['Decline Bench Press', ['barbell', 'bench'], ['chest', 'triceps'], 'strength', 'weight', 'Head lower than hips, bar to lower chest.'],
  ['Close-grip Bench Press', ['barbell', 'bench'], ['triceps', 'chest'], 'strength', 'weight', 'Hands shoulder-width, elbows tucked.'],
  ['Overhead Press', 'barbell', ['shoulders', 'triceps'], 'strength', 'weight', 'Standing, press the bar from collarbone to overhead.'],
  ['Push Press', 'barbell', ['shoulders', 'triceps', 'quads'], 'plyo', 'weight', 'Small knee dip, drive the bar overhead.'],
  ['Squat', 'barbell', ['quads', 'glutes', 'hamstrings'], 'strength', 'weight', 'Bar on upper back, squat to at least thighs level.'],
  ['Front Squat', 'barbell', ['quads', 'glutes', 'abs'], 'strength', 'weight', 'Bar on the front of the shoulders, elbows high.'],
  ['Deadlift', 'barbell', ['hamstrings', 'glutes', 'lats'], 'strength', 'weight', 'Bar over mid-foot, flat back, stand up tall.'],
  ['Sumo Deadlift', 'barbell', ['glutes', 'quads', 'hamstrings'], 'strength', 'weight', 'Wide stance, hands inside the knees.'],
  ['Romanian Deadlift', 'barbell', ['hamstrings', 'glutes'], 'strength', 'weight', 'Soft knees, push hips back, bar to mid-shin.'],
  ['Good Morning', 'barbell', ['hamstrings', 'lats'], 'strength', 'weight', 'Bar on back, hinge forward with a flat back.'],
  ['Hip Thrust', ['barbell', 'bench'], ['glutes', 'hamstrings'], 'strength', 'weight', 'Shoulders on a bench, bar on hips, drive up.'],
  ['Barbell Lunge', 'barbell', ['quads', 'glutes'], 'strength', 'weight', 'Lunge with the bar on your back.'],
  ['Barbell Row', 'barbell', ['lats', 'traps', 'biceps'], 'strength', 'weight', 'Hinge to 45°, pull the bar to your belly.'],
  ['Pendlay Row', 'barbell', ['lats', 'traps'], 'strength', 'weight', 'Back flat to the floor, row from a dead stop each rep.'],
  ['Barbell Curl', 'barbell', ['biceps', 'forearms'], 'strength', 'weight', 'Elbows still, curl the bar to your shoulders.'],
  ['EZ-bar Curl', 'barbell', ['biceps'], 'strength', 'weight', 'Curl with the angled bar; easier on wrists.'],
  ['Shrug', 'barbell', ['traps'], 'strength', 'weight', 'Hold the bar, shoulders straight up, pause.'],
  ['Power Clean', 'barbell', ['hamstrings', 'glutes', 'traps'], 'plyo', 'weight', 'Explode from the floor and catch the bar on your shoulders.'],
  ['Barbell Calf Raise', 'barbell', ['calves'], 'strength', 'weight', 'Bar on back, rise onto toes.'],
  ['Landmine Press', 'barbell', ['shoulders', 'chest'], 'strength', 'weight', 'One end of the bar in a corner, press the other end up.'],
  ['Barbell Rollout', 'barbell', ['abs', 'lats'], 'core', 'reps', 'Kneel, roll the loaded bar forward and pull back with abs.'],

  // ---- Kettlebell ------------------------------------------------------------------------------
  ['Kettlebell Swing', 'kettlebell', ['glutes', 'hamstrings', 'abs'], 'cardio', 'weight', 'Hinge and snap the hips to float the bell to chest height.'],
  ['Kettlebell Goblet Squat', 'kettlebell', ['quads', 'glutes'], 'strength', 'weight', 'Hold the bell by the horns at your chest, squat deep.'],
  ['Kettlebell Deadlift', 'kettlebell', ['hamstrings', 'glutes'], 'strength', 'weight', 'Bell between feet, hinge and stand.'],
  ['Kettlebell Clean and Press', 'kettlebell', ['shoulders', 'glutes', 'triceps'], 'strength', 'weight', 'Clean the bell to the rack, press overhead.'],
  ['Kettlebell Snatch', 'kettlebell', ['shoulders', 'glutes', 'hamstrings'], 'plyo', 'weight', 'Swing the bell straight to overhead in one move.'],
  ['Turkish Get-up', 'kettlebell', ['shoulders', 'abs', 'glutes'], 'core', 'weight', 'Bell overhead, go from lying to standing and back.'],
  ['Kettlebell Row', 'kettlebell', ['lats', 'biceps'], 'strength', 'weight', 'Hinge, row the bell to your hip.'],
  ['Kettlebell Halo', 'kettlebell', ['shoulders', 'abs'], 'mobility', 'reps', 'Circle the bell around your head, both ways.'],
  ['Kettlebell Windmill', 'kettlebell', ['abs', 'shoulders', 'hamstrings'], 'core', 'weight', 'Bell overhead, hinge sideways to touch the floor.'],
  ['Kettlebell Thruster', 'kettlebell', ['quads', 'shoulders'], 'cardio', 'weight', 'Squat with the bell racked, press as you stand.'],
  ['Suitcase Carry', 'kettlebell', ['abs', 'forearms', 'traps'], 'core', 'time', 'Heavy bell in one hand, walk without leaning.'],

  // ---- Bands -----------------------------------------------------------------------------------
  ['Band Chest Press', 'band', ['chest', 'triceps'], 'strength', 'reps', 'Band behind your back, press forward.'],
  ['Band Fly', 'band', ['chest'], 'strength', 'reps', 'Anchor behind, arms slightly bent, hug forward.'],
  ['Band Push-up', 'band', ['chest', 'triceps'], 'strength', 'reps', 'Push-up with a band across your back.'],
  ['Band Row', 'band', ['lats', 'biceps', 'traps'], 'strength', 'reps', 'Anchor in front, pull hands to your ribs.'],
  ['Band Lat Pulldown', 'band', ['lats', 'biceps'], 'strength', 'reps', 'Anchor high, pull elbows down to your sides.'],
  ['Band Pull-apart', 'band', ['shoulders', 'traps'], 'strength', 'reps', 'Arms straight in front, pull the band apart to your chest.'],
  ['Band Face Pull', 'band', ['shoulders', 'traps'], 'strength', 'reps', 'Anchor at face height, pull to your eyes, elbows high.'],
  ['Band Shoulder Press', 'band', ['shoulders', 'triceps'], 'strength', 'reps', 'Stand on the band, press overhead.'],
  ['Band Lateral Raise', 'band', ['shoulders'], 'strength', 'reps', 'Stand on the band, raise arms to the sides.'],
  ['Band Curl', 'band', ['biceps'], 'strength', 'reps', 'Stand on the band, curl up.'],
  ['Band Tricep Pushdown', 'band', ['triceps'], 'strength', 'reps', 'Anchor high, push down until arms are straight.'],
  ['Band Overhead Extension', 'band', ['triceps'], 'strength', 'reps', 'Band behind you, extend arms overhead.'],
  ['Band Squat', 'band', ['quads', 'glutes'], 'strength', 'reps', 'Stand on the band, handles at shoulders, squat.'],
  ['Band Deadlift', 'band', ['hamstrings', 'glutes'], 'strength', 'reps', 'Stand on the band, hinge and stand tall.'],
  ['Band Good Morning', 'band', ['hamstrings', 'lats'], 'strength', 'reps', 'Band under feet and over neck, hinge forward.'],
  ['Band Glute Bridge', 'band', ['glutes'], 'strength', 'reps', 'Mini band above the knees, bridge and push knees out.'],
  ['Band Lateral Walk', 'band', ['glutes'], 'strength', 'reps', 'Mini band at the knees or ankles, step sideways in a half squat.'],
  ['Band Kickback', 'band', ['glutes'], 'strength', 'reps', 'Band around ankles, kick one leg back.'],
  ['Band Pallof Press', 'band', ['abs'], 'core', 'reps', 'Anchor at your side, press straight out and resist the twist.'],
  ['Band Woodchop', 'band', ['abs', 'shoulders'], 'core', 'reps', 'Pull the band diagonally across your body, high to low.'],
  ['Assisted Pull-up', ['band', 'pullup_bar'], ['lats', 'biceps'], 'strength', 'reps', 'Band looped on the bar under a knee or foot to help you up.'],
  ['Band Hip Abduction', 'band', ['glutes'], 'strength', 'reps', 'Seated, mini band at the knees, push knees apart.'],

  // ---- Cable -----------------------------------------------------------------------------------
  ['Cable Fly', 'cable', ['chest'], 'strength', 'weight', 'Handles from high or mid, bring hands together in front.'],
  ['Cable Crossover', 'cable', ['chest'], 'strength', 'weight', 'High to low fly, crossing hands at the bottom.'],
  ['Lat Pulldown', 'cable', ['lats', 'biceps'], 'strength', 'weight', 'Pull the bar to your upper chest, elbows down.'],
  ['Close-grip Pulldown', 'cable', ['lats', 'biceps'], 'strength', 'weight', 'Narrow handle, pull to your chest.'],
  ['Straight-arm Pulldown', 'cable', ['lats'], 'strength', 'weight', 'Arms straight, sweep the bar down to your thighs.'],
  ['Seated Cable Row', 'cable', ['lats', 'traps', 'biceps'], 'strength', 'weight', 'Sit tall, pull the handle to your belly.'],
  ['Face Pull', 'cable', ['shoulders', 'traps'], 'strength', 'weight', 'Rope at face height, pull to your eyes, elbows high.'],
  ['Cable Lateral Raise', 'cable', ['shoulders'], 'strength', 'weight', 'One arm at a time, raise out to the side.'],
  ['Tricep Pushdown', 'cable', ['triceps'], 'strength', 'weight', 'Elbows pinned, push the bar or rope down.'],
  ['Overhead Cable Extension', 'cable', ['triceps'], 'strength', 'weight', 'Facing away, extend the rope overhead.'],
  ['Cable Curl', 'cable', ['biceps'], 'strength', 'weight', 'Curl the bar from a low pulley.'],
  ['Cable Crunch', 'cable', ['abs'], 'core', 'weight', 'Kneel, rope by your head, crunch down.'],
  ['Cable Woodchop', 'cable', ['abs', 'shoulders'], 'core', 'weight', 'Rotate the handle diagonally across your body.'],
  ['Cable Kickback', 'cable', ['glutes'], 'strength', 'weight', 'Ankle strap, kick the leg straight back.'],
  ['Cable Pull-through', 'cable', ['glutes', 'hamstrings'], 'strength', 'weight', 'Facing away, rope between legs, hinge and stand.'],

  // ---- Machines --------------------------------------------------------------------------------
  ['Chest Press Machine', 'machine', ['chest', 'triceps'], 'strength', 'weight', 'Handles at mid-chest, press forward.'],
  ['Pec Deck', 'machine', ['chest'], 'strength', 'weight', 'Arms on the pads, squeeze together.'],
  ['Shoulder Press Machine', 'machine', ['shoulders', 'triceps'], 'strength', 'weight', 'Press the handles overhead.'],
  ['Reverse Pec Deck', 'machine', ['shoulders', 'traps'], 'strength', 'weight', 'Face the pad, open arms back.'],
  ['Machine Row', 'machine', ['lats', 'traps'], 'strength', 'weight', 'Chest on the pad, pull handles back.'],
  ['Assisted Pull-up Machine', 'machine', ['lats', 'biceps'], 'strength', 'weight', 'Knees on the pad; more weight = more help.'],
  ['Leg Press', 'machine', ['quads', 'glutes'], 'strength', 'weight', 'Lower the sled until knees reach 90°, press.'],
  ['Hack Squat', 'machine', ['quads', 'glutes'], 'strength', 'weight', 'Shoulders under the pads, squat deep.'],
  ['Leg Extension', 'machine', ['quads'], 'strength', 'weight', 'Straighten the legs, pause at the top.'],
  ['Leg Curl', 'machine', ['hamstrings'], 'strength', 'weight', 'Curl heels toward your glutes.'],
  ['Hip Abduction', 'machine', ['glutes'], 'strength', 'weight', 'Seated, push knees out against the pads.'],
  ['Hip Adduction', 'machine', ['quads'], 'strength', 'weight', 'Seated, squeeze knees together.'],
  ['Seated Calf Raise', 'machine', ['calves'], 'strength', 'weight', 'Knees under the pad, raise heels.'],
  ['Smith Machine Squat', 'machine', ['quads', 'glutes'], 'strength', 'weight', 'Squat with the bar on a guided track.'],
  ['Glute Kickback Machine', 'machine', ['glutes'], 'strength', 'weight', 'Push the platform back with one leg.'],
  ['Ab Crunch Machine', 'machine', ['abs'], 'core', 'weight', 'Crunch forward against the pads.'],

  // ---- Suspension, balls, box, rope ------------------------------------------------------------
  ['Suspension Row', 'suspension', ['lats', 'biceps'], 'strength', 'reps', 'Lean back holding the straps, pull your chest up.'],
  ['Suspension Push-up', 'suspension', ['chest', 'triceps', 'abs'], 'strength', 'reps', 'Push-up with hands in the straps.'],
  ['Suspension Pistol Squat', 'suspension', ['quads', 'glutes'], 'strength', 'reps', 'One-leg squat holding the straps for help.'],
  ['Suspension Hamstring Curl', 'suspension', ['hamstrings', 'glutes'], 'strength', 'reps', 'Heels in the straps, hips up, curl heels in.'],
  ['Suspension Pike', 'suspension', ['abs', 'shoulders'], 'core', 'reps', 'Feet in straps, plank, pike hips up.'],
  ['Medicine Ball Slam', 'medicine_ball', ['lats', 'abs', 'shoulders'], 'plyo', 'reps', 'Ball overhead, slam it into the floor.'],
  ['Wall Ball', 'medicine_ball', ['quads', 'shoulders'], 'cardio', 'reps', 'Squat and throw the ball to a target on the wall.'],
  ['Medicine Ball Russian Twist', 'medicine_ball', ['abs'], 'core', 'reps', 'Russian twist holding the ball.'],
  ['Medicine Ball Chest Pass', 'medicine_ball', ['chest', 'triceps'], 'plyo', 'reps', 'Throw the ball hard from your chest against a wall.'],
  ['Stability Ball Crunch', 'stability_ball', ['abs'], 'core', 'reps', 'Lower back on the ball, crunch up.'],
  ['Stability Ball Hamstring Curl', 'stability_ball', ['hamstrings', 'glutes'], 'strength', 'reps', 'Heels on the ball, hips up, roll it in.'],
  ['Stability Ball Pike', 'stability_ball', ['abs', 'shoulders'], 'core', 'reps', 'Shins on the ball, pike hips up.'],
  ['Stir the Pot', 'stability_ball', ['abs'], 'core', 'time', 'Forearms on the ball in a plank, draw small circles.'],
  ['Box Jump', 'box', ['quads', 'glutes', 'calves'], 'plyo', 'reps', 'Jump onto the box, step down.'],
  ['Step-up', 'box', ['quads', 'glutes'], 'strength', 'reps', 'Step up, drive through the front heel, step down.'],
  ['Elevated Glute Bridge', 'box', ['glutes', 'hamstrings'], 'strength', 'reps', 'Feet on a step, bridge up.'],
  ['Jump Rope', 'jump_rope', ['calves', 'shoulders'], 'cardio', 'minutes', 'Light bounces on the balls of your feet.'],
  ['Double Unders', 'jump_rope', ['calves', 'shoulders'], 'cardio', 'reps', 'Rope passes twice under each jump.'],

  // ---- Cardio machines -------------------------------------------------------------------------
  ['Treadmill', 'cardio_machine', ['quads', 'calves'], 'cardio', 'minutes', 'Run or walk; add incline to work harder.'],
  ['Incline Walk', 'cardio_machine', ['glutes', 'calves', 'hamstrings'], 'cardio', 'minutes', 'Treadmill at a steep incline, brisk walk, no holding on.'],
  ['Bike', 'cardio_machine', ['quads', 'calves'], 'cardio', 'minutes', 'Stationary bike at a steady effort.'],
  ['Rowing Machine', 'cardio_machine', ['lats', 'quads', 'hamstrings'], 'cardio', 'minutes', 'Legs, then lean back, then pull; reverse on the way in.'],
  ['Elliptical', 'cardio_machine', ['quads', 'glutes'], 'cardio', 'minutes', 'Smooth strides, push and pull the handles.'],
  ['Stair Climber', 'cardio_machine', ['glutes', 'quads', 'calves'], 'cardio', 'minutes', 'Steady steps, stand tall.'],
  ['Assault Bike', 'cardio_machine', ['quads', 'shoulders'], 'cardio', 'minutes', 'Push and pull the arms while pedaling hard.'],
  ['Ski Erg', 'cardio_machine', ['lats', 'triceps', 'abs'], 'cardio', 'minutes', 'Pull the handles down with a hip hinge.'],
]

export const LIBRARY: LibraryExercise[] = ROWS.map(([name, equipment, muscles, type, tracking, cue]) => ({
  name, equipment: Array.isArray(equipment) ? equipment : [equipment], muscles, type, tracking, cue,
}))

const BY_NAME = new Map(LIBRARY.map((e) => [e.name.toLowerCase(), e]))
export const findExercise = (name: string): LibraryExercise | undefined => BY_NAME.get(name.trim().toLowerCase())

/** What each set records, for logging labels. Unknown names log weight × reps. */
export const trackingOf = (name: string): Tracking => findExercise(name)?.tracking ?? 'weight'

export const TRACKING_LABEL: Record<Tracking, { amount: string; short: string }> = {
  weight: { amount: 'Reps', short: '' },
  reps: { amount: 'Reps', short: '' },
  time: { amount: 'Seconds', short: 's' },
  minutes: { amount: 'Minutes', short: 'min' },
}

/** Can you do it with this equipment? Bodyweight is always available, and a bench works as a box or step. */
export const canDo = (e: LibraryExercise, have: ReadonlySet<Equipment>) =>
  e.equipment.every((q) => q === 'bodyweight' || have.has(q) || (q === 'box' && have.has('bench')))

export interface LibraryFilter {
  query?: string
  muscle?: Muscle | null
  type?: ExerciseType | null
  /** Only moves you can do with this equipment (null = no limit). */
  have?: ReadonlySet<Equipment> | null
}

export function searchLibrary({ query = '', muscle = null, type = null, have = null }: LibraryFilter): LibraryExercise[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return LIBRARY.filter((e) => {
    if (muscle && !e.muscles.includes(muscle)) return false
    if (type && e.type !== type) return false
    if (have && !canDo(e, have)) return false
    const text = `${e.name} ${e.equipment.map((q) => EQUIPMENT_LABEL[q]).join(' ')}`.toLowerCase()
    return words.every((w) => text.includes(w))
  })
}
