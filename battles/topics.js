/* Math Battles: every topic students can battle in.
   Battles open the real apps (../<app>/), so an update to an app reaches the game by itself.

   HOW TO ADD A NEW TOPIC (when you build a new app): copy a line below and change it.
     id        short name, never change it later
     sec, ch   Sec level and chapter, as on the hub. A mixed "All Sec 2" battle draws from every topic with sec: 2
     app       the app's folder
     sections  [words on the app's tab, name students see]. "Word problems#2" means the second tab with those words
     levels: false   only for an app without Easy / Medium / Hard buttons
     time      (optional, on a topic, or in { } at the end of a section) 2 gives twice the usual time, for long questions
     quick     (optional) the id of its quick-fire questions, in QUICKFIRE in index.html
   Then follow the checks under "Adding" in SETUP.md. */
window.MB_TOPICS = [
  { id: 'prime', sec: 1, ch: '1', name: 'Primes, HCF and LCM', icon: '🧱', app: 'prime-factors', quick: 'prime',
    sections: [['Prime factorisation', 'Prime factorisation'], ['HCF', 'HCF'], ['LCM', 'LCM'], ['Perfect squares', 'Perfect squares & cubes'], ['Exam questions', 'Exam questions']] },
  { id: 'neg', sec: 1, ch: '2', name: 'Negative Numbers', icon: '±', app: 'negative-numbers', quick: 'neg',
    sections: [['Add & subtract', 'Add & subtract'], ['Multiply & divide', 'Multiply & divide'], ['Brackets', 'Brackets & powers'], ['Fractions', 'Fractions']] },
  { id: 'approx', sec: 1, ch: '3', name: 'Approximation and Estimation', icon: '≈', app: 'approximation', quick: 'approx',
    sections: [['Nearest 10', 'Nearest 10, 100…'], ['whole numbers', 'S.f.: whole numbers'], ['decimals', 'S.f.: decimals'], ['Real world', 'Real world'], ['S.f. estimate', 'S.f. estimate'], ['Over or under', 'Over or under?']] },
  { id: 'algebra', sec: 1, ch: '4', name: 'Basic Algebra', icon: '𝑥', app: 'algebra',
    sections: [['Notation', 'Notation'], ['Like terms', 'Like terms'], ['Expanding', 'Expanding'], ['Factorising', 'Factorising'], ['Fractions', 'Fractions']] },
  { id: 'lineq', sec: 1, ch: '5', name: 'Linear Equations', icon: '⚖️', app: 'linear-equations',
    sections: [['Linear equations', 'Linear equations'], ['Fractions & decimals', 'Fractions & decimals'], ['Fractional equations', 'Fractional equations'], ['Word problems', 'Word problems'], ['Formulae', 'Formulae']] },
  { id: 'lingraph', sec: 1, ch: '6', name: 'Linear Functions and Graphs', icon: '📈', app: 'linear-graphs',
    sections: [['Coordinates', 'Coordinates'], ['Table to graph', 'Table to graph'], ['Reading a graph', 'Reading a graph'], ['Gradient', 'Gradient'], ['Real-world', 'Real-world graphs']] },
  { id: 'pattern', sec: 1, ch: '7', name: 'Number Patterns', icon: '🔢', app: 'number-patterns',
    sections: [['Missing terms', 'Missing terms'], ['Find a term', 'Find a term'], ['General term', 'General term'], ['Patterns in figures', 'Patterns in figures']] },
  { id: 'percent', sec: 1, ch: '8', name: 'Percentage', icon: '%', app: 'percentage',
    sections: [['Fractions, decimals', 'Fractions, decimals, %'], ['Percentage of', 'Percentage of a quantity'], ['Percentage change', 'Percentage change'], ['Money', 'Money']] },
  { id: 'ratio', sec: 1, ch: '9', name: 'Ratio, Rate, Speed and Finance', icon: '🚲', app: 'ratio-rate',
    sections: [['Ratios', 'Ratios'], ['Ratio problems', 'Ratio problems'], ['/Rate', 'Rate'], ['Simple interest', 'Simple interest'], ['Hire purchase', 'Hire purchase'], ['Currency', 'Currency'], ['Income tax', 'Income tax'], ['Speed', 'Speed']] },
  { id: 'angles', sec: 1, ch: '10–11', name: 'Angles, Triangles and Polygons', icon: '∠', app: 'angles-polygons',
    sections: [['Types of angles', 'Types of angles'], ['Angle properties', 'Angle properties'], ['Solve for angles', 'Solve for angles'], ['Triangles', 'Triangles & quadrilaterals'], ['Polygons', 'Polygons'], ['Constructions', 'Constructions']] },
  { id: 'area', sec: 1, ch: '12–13', name: 'Perimeter, Area and Volume', icon: '▱', app: 'area-volume',
    sections: [['Basic figures', 'Basic figures'], ['Parallelograms', 'Parallelograms'], ['Trapeziums', 'Trapeziums'], ['Composite figures', 'Composite figures'], ['Prism volume', 'Prism volume'], ['Prism surface', 'Prism surface area'], ['Cylinders', 'Cylinders'], ['Composite solids', 'Composite solids']] },
  { id: 'datahand', sec: 1, ch: '14', name: 'Statistical Data Handling', icon: '📊', app: 'data-handling',
    sections: [['Bar graph', 'Bar graph'], ['Pie chart', 'Pie chart'], ['Line graph', 'Line graph'], ['Misleading', 'Misleading?'], ['Investigate', 'Investigate & key words']] },

  { id: 'simul', sec: 2, ch: '1', name: 'Simultaneous Equations', icon: '╳', app: 'simultaneous-equations',
    sections: [['Graphical', 'Graphical method'], ['Parallel', 'Parallel & coincident lines'], ['Elimination', 'Elimination'], ['Substitution', 'Substitution']] },
  { id: 'ineq2', sec: 2, ch: '2', name: 'Linear Inequalities', icon: '≤', app: 'inequalities',
    sections: [['Number line', 'Number line'], ['Solving', 'Solving'], ['Word problems', 'Word problems']] },
  { id: 'expand', sec: 2, ch: '3–4', name: 'Expansion and Factorisation', icon: '( )²', app: 'expansion-factorisation',
    sections: [['Expand', 'Expand'], ['Factorise', 'Factorise'], ['Grouping', 'Grouping'], ['Identities', 'Identities']] },
  { id: 'quad2', sec: 2, ch: '5', name: 'Quadratic Equations and Graphs', icon: '∪', app: 'quadratic-equations-graphs',
    sections: [['Solving by Factorisation', 'Solving by factorisation'], ['Word Problems', 'Word problems'], ['Quadratic Graphs', 'Quadratic graphs'], ['Graph Question', 'Graph question']] },
  { id: 'algfrac', sec: 2, ch: '6', name: 'Algebraic Fractions and Formulae', icon: '➗', app: 'algebraic-fractions',
    sections: [['Simplifying', 'Simplifying'], ['Multiply & divide', 'Multiply & divide'], ['Add & subtract', 'Add & subtract'], ['Solving equations', 'Solving equations'], ['Changing the subject', 'Changing the subject']] },
  { id: 'proportion', sec: 2, ch: '7', name: 'Direct and Inverse Proportion', icon: '∝', app: 'proportion',
    sections: [['Direct proportion', 'Direct proportion'], ['Inverse proportion', 'Inverse proportion'], ['Word problems', 'Word problems']] },
  { id: 'consim2', sec: 2, ch: '8', name: 'Congruence, Similarity and Map Scale', icon: '≡', app: 'congruence-similarity',
    sections: [['Congruence', 'Congruence'], ['Similarity', 'Similarity'], ['map scale', 'Enlargement & map scale']] },
  { id: 'pythag', sec: 2, ch: '9', name: 'Pythagoras’ Theorem', icon: '◺', app: 'pythagoras-theorem',
    sections: [['Pythagoras', 'Pythagoras’ Theorem'], ['Real-world', 'Real-world problems'], ['Converse', 'Converse']] },
  { id: 'trigratio', sec: 2, ch: '10', name: 'Trigonometric Ratios', icon: 'θ', app: 'trigonometric-ratios',
    sections: [['Constructing ratios', 'Constructing ratios'], ['Finding a length', 'Finding a length'], ['Finding an angle', 'Finding an angle'], ['Putting it together', 'Putting it together']] },
  { id: 'solids', sec: 2, ch: '11', name: 'Pyramids, Cones and Spheres', icon: '🔺', app: 'pyramids-cones-spheres',
    sections: [['Spheres', 'Spheres & hemispheres'], ['Cones', 'Cones'], ['Pyramids', 'Pyramids'], ['Composite solids', 'Composite solids']] },
  { id: 'statdiag', sec: 2, ch: '13–14', name: 'Statistical Diagrams and Averages', icon: '📉', app: 'statistical-diagrams',
    sections: [['Dot diagrams', 'Dot diagrams'], ['Stem-and-leaf', 'Stem-and-leaf'], ['Histograms', 'Histograms'], ['Mean', 'Mean'], ['Median', 'Median'], ['Mode', 'Mode'], ['All three', 'All three'], ['Misleading', 'Misleading?']] },

  { id: 'quad3', sec: 3, ch: '1', name: 'Quadratic Equations and Functions', icon: '𝑥²', app: 'quadratic-equations',
    sections: [['1Completing the Square', 'Completing the square'], ['Solving by Completing', 'Solving by completing the square'], ['Quadratic Formula', 'Quadratic formula'], ['Graphs of Quadratics', 'Graphs of quadratics'], ['Applications', 'Applications']] },
  { id: 'ineq3', sec: 3, ch: '2', name: 'Simultaneous Inequalities', icon: '≥', app: 'inequalities',
    sections: [['Simultaneous inequalities', 'Simultaneous inequalities'], ['Word problems#2', 'Word problems']] },
  { id: 'indices', sec: 3, ch: '3', name: 'Indices and Standard Form', icon: 'aⁿ', app: 'indices',
    sections: [['Laws of Indices', 'Laws of indices'], ['Zero, Negative', 'Zero, negative & rational'], ['Put It Together', 'Put it together'], ['Compound Interest', 'Compound interest'], ['Standard Form', 'Standard form']] },
  { id: 'coord', sec: 3, ch: '4', name: 'Coordinate Geometry', icon: '📍', app: 'coordinate-geometry',
    sections: [['Length of a Line', 'Length of a line segment'], ['2Gradient', 'Gradient'], ['Equation of a Straight', 'Equation of a line'], ['Problem Solving', 'Problem solving']] },
  { id: 'graphs', sec: 3, ch: '5', name: 'Graphs of Functions', icon: '∿', app: 'graphs-of-functions',
    sections: [['Identify the graph', 'Identify the graph'], ['Sketch questions', 'Sketch questions'], ['Graph question', 'Graph question', { time: 2 }], ['Real-world graphs', 'Real-world graphs']] },
  { id: 'trig', sec: 3, ch: '6–7', name: 'Trigonometry and Bearings', icon: '📐', app: 'trigonometry', quick: 'trig',
    sections: [['Sine & cosine rule', 'Sine & cosine rule'], ['Area', 'Area of a triangle'], ['Elevation', 'Elevation & depression'], ['Bearings', 'Bearings'], ['3D problems', '3D problems'], ['Exam questions', 'Exam questions']] },
  { id: 'arc', sec: 3, ch: '8', name: 'Arc Length, Sector and Radians', icon: '🍕', app: 'arc-sector-radian',
    sections: [['Arc Length', 'Arc length'], ['Area of a Sector', 'Area of a sector'], ['Radian Measure', 'Radian measure'], ['Problem Solving', 'Problem solving']] },
  { id: 'similar', sec: 3, ch: '9–10', name: 'Congruence and Similarity Tests', icon: '△', app: 'similarity-congruence', quick: 'similar',
    sections: [['Constructions', 'Constructions'], ['Congruency', 'Congruency'], ['Similarity', 'Similarity'], ['Similar areas', 'Similar areas & volumes']] },
  { id: 'circle', sec: 3, ch: '11', name: 'Properties of Circles', icon: '◯', app: 'circle-properties',
    sections: [['drills', 'Theorem drills'], ['proof', 'Proof builder']] },

  { id: 'sets', sec: 4, ch: '1', name: 'Set Language and Notation', icon: '◎', app: 'sets', quick: 'sets',
    sections: [['Fill the Venn', 'Fill the Venn'], ['Subsets', 'Subsets'], ['Find the set', 'Find the set'], ['Shade the region', 'Shade the region']] },
  { id: 'prob', sec: 4, ch: '2', name: 'Probability of Combined Events', icon: '🎲', app: 'probability', quick: 'prob',
    sections: [['Possibility diagrams', 'Possibility diagrams'], ['Tree diagrams', 'Tree diagrams'], ['Complete the tree', 'Complete the tree'], ['Algebra', 'Algebra'], ['From data', 'From data']] },
  { id: 'stats', sec: 4, ch: '3', name: 'Statistical Data Analysis', icon: '📦', app: 'data-analysis', quick: 'stats',
    sections: [['Reading the curve', 'Reading the curve'], ['Median & quartiles', 'Median & quartiles'], ['Box-and-whisker', 'Box-and-whisker'], ['Calculator', 'Calculator: mean & SD'], ['Understanding SD', 'Understanding SD'], ['Exam mix', 'Exam mix']] },
  { id: 'matrix', sec: 4, ch: '4', name: 'Matrices', icon: '▦', app: 'matrices', quick: 'matrix',
    sections: [['Scalar', 'Scalar & addition'], ['Multiplication lab', 'Multiplication lab'], ['Exam questions', 'Exam questions']] },
  { id: 'vector', sec: 4, ch: '5', name: 'Vectors in Two Dimensions', icon: '↗', app: 'vectors', quick: 'vector',
    sections: [['Walk a path', 'Walk a path'], ['Scale factors', 'Scale factors & ratios'], ['Parallel', 'Parallel & collinear'], ['Position vectors', 'Position vectors'], ['Two routes', 'Two routes (h and k)'], ['Exam style', 'Exam style']] },
  { id: 'prwc', sec: 4, ch: '6', name: 'Real-World Contexts', icon: '🌏', app: 'prwc', time: 3,
    sections: [['Money & profit', 'Money & profit'], ['Best deal', 'Best deal'], ['Tax, loans', 'Tax, loans & pay'], ['Packing', 'Packing & volume'], ['Travel', 'Travel & maps'], ['Angles', 'Angles & trig'], ['Energy', 'Energy & health']] }
];
