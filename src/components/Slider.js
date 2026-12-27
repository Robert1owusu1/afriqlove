import ReactSlick from 'react-slick';

// react-slick is a CommonJS package, so Vite 8 can hand over its wrapper object instead of the component.
export default ReactSlick.default ?? ReactSlick;
