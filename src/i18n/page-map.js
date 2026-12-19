// Page id -> [Astro template, copy dictionary name] for the static pages served under /es/.
import Home from '../templates/Home.astro';
import SellYourHouse from '../templates/SellYourHouse.astro';
import GetACashOffer from '../templates/GetACashOffer.astro';
import SellAsIs from '../templates/SellAsIs.astro';
import AvoidForeclosure from '../templates/AvoidForeclosure.astro';
import ProbateHelp from '../templates/ProbateHelp.astro';
import SeniorLiving from '../templates/SeniorLiving.astro';
import HowWeBuy from '../templates/HowWeBuy.astro';
import Compare from '../templates/Compare.astro';
import Faq from '../templates/Faq.astro';
import OurCompany from '../templates/OurCompany.astro';
import ContactUs from '../templates/ContactUs.astro';
import Testimonials from '../templates/Testimonials.astro';
import SeniorCare from '../templates/SeniorCare.astro';
import Media from '../templates/Media.astro';
import ResourcePage from '../templates/ResourcePage.astro';
import Privacy from '../templates/Privacy.astro';
import Terms from '../templates/Terms.astro';
import Review from '../templates/Review.astro';
import BlogIndex from '../templates/BlogIndex.astro';

export const pages = {
  home: [Home, 'home'], 'sell-your-house': [SellYourHouse, 'sell-your-house'], 'get-a-cash-offer-today': [GetACashOffer, 'get-a-cash-offer-today'],
  'sell-my-house-as-is': [SellAsIs, 'sell-my-house-as-is'], 'avoid-foreclosure': [AvoidForeclosure, 'avoid-foreclosure'], 'probate-help': [ProbateHelp, 'probate-help'],
  'senior-living-transition': [SeniorLiving, 'senior-living-transition'], 'how-we-buy-houses': [HowWeBuy, 'how-we-buy-houses'], compare: [Compare, 'compare'], faq: [Faq, 'faq'],
  'our-company': [OurCompany, 'our-company'], 'contact-us': [ContactUs, 'contact-us'], testimonials: [Testimonials, 'testimonials'],
  'making-the-transition-easier': [SeniorCare, 'making-the-transition-easier'], media: [Media, 'media'], 'resource-page': [ResourcePage, 'resource-page'],
  privacy: [Privacy, 'privacy'], 'terms-and-conditions': [Terms, 'terms-and-conditions'], review: [Review, 'review'], blog: [BlogIndex, 'blog-index'],
};

