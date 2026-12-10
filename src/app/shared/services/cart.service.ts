import { inject, Injectable } from "@angular/core";
import { BehaviorSubject, map, Observable } from "rxjs";
import { CartItem } from "../models/CartItem";
import { CoursesInterface } from "../models/Courses.interface";
import { ToastService } from "./toast.service";

const CART_STORAGE_KEY = "cart" ;

@Injectable({
  providedIn : 'root'
})

export class CartService {
  private toast : ToastService = inject(ToastService) ;
  private CartSubject : BehaviorSubject<CartItem[]> = new BehaviorSubject<CartItem[]>(this.loadCart()) ;

  items$ : Observable<CartItem[]> = this.CartSubject.asObservable() ;
  count$ : Observable<number> = this.items$.pipe(map((items) => items.length)) ;
  total$ : Observable<number> = this.items$.pipe(map((items) => items.reduce((sum , item) => sum + this.priceOf(item.course) , 0))) ;

  priceOf(course : CoursesInterface) : number {
    return Number(course.price) || 0 ;
  }

  add(course : CoursesInterface) : void {
    if (!course.is_in_inventory) {
      this.toast.error(`${course.name} is out of stock`) ;
      return ;
    }
    const items = this.CartSubject.value ;
    if (items.some((item) => item.course.id === course.id)) {
      this.toast.error(`${course.name} is already in your cart`) ;
      return ;
    }
    this.update([...items , { course }]) ;
    this.toast.success(`${course.name} added to cart`) ;
  }

  remove(id : number) : void {
    this.update(this.CartSubject.value.filter((item) => item.course.id !== id)) ;
  }

  clear() : void {
    this.update([]) ;
  }

  private update(items : CartItem[]) : void {
    this.CartSubject.next(items) ;
    try {
      localStorage.setItem(CART_STORAGE_KEY , JSON.stringify(items)) ;
    } catch {}
  }

  private loadCart() : CartItem[] {
    try {
      const stored = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? "[]") ;
      return Array.isArray(stored)
        ? stored.filter((item) => item?.course?.id != null).map((item) => ({ course : item.course }))
        : [] ;
    } catch {
      return [] ;
    }
  }
}
