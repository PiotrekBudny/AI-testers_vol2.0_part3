export interface AboutContent {
  heading: string;
  statValues: string[];
}

export function createAboutContent(): AboutContent {
  return {
    heading: 'About Pixelarium',
    statValues: ['127', '2,450', '890', '34'],
  };
}
