const quick={
python:`def quicksort(values):\n    if len(values) <= 1:\n        return values[:]\n    pivot = values[len(values) // 2]\n    lower = [x for x in values if x < pivot]\n    equal = [x for x in values if x == pivot]\n    upper = [x for x in values if x > pivot]\n    return quicksort(lower) + equal + quicksort(upper)\n\nprint(quicksort([8, 3, 5, 3, 1]))`,
javascript:`function quicksort(values) {\n  if (values.length <= 1) return [...values];\n  const pivot = values[Math.floor(values.length / 2)];\n  const lower = values.filter(x => x < pivot);\n  const equal = values.filter(x => x === pivot);\n  const upper = values.filter(x => x > pivot);\n  return [...quicksort(lower), ...equal, ...quicksort(upper)];\n}\n\nconsole.log(quicksort([8, 3, 5, 3, 1]));`,
typescript:`function quicksort(values: number[]): number[] {\n  if (values.length <= 1) return [...values];\n  const pivot = values[Math.floor(values.length / 2)];\n  return [\n    ...quicksort(values.filter(x => x < pivot)),\n    ...values.filter(x => x === pivot),\n    ...quicksort(values.filter(x => x > pivot)),\n  ];\n}\n\nconsole.log(quicksort([8, 3, 5, 3, 1]));`,
rust:`fn quicksort(values: &[i32]) -> Vec<i32> {\n    if values.len() <= 1 { return values.to_vec(); }\n    let pivot = values[values.len() / 2];\n    let lower: Vec<_> = values.iter().copied().filter(|&x| x < pivot).collect();\n    let equal: Vec<_> = values.iter().copied().filter(|&x| x == pivot).collect();\n    let upper: Vec<_> = values.iter().copied().filter(|&x| x > pivot).collect();\n    let mut result = quicksort(&lower);\n    result.extend(equal);\n    result.extend(quicksort(&upper));\n    result\n}\n\nfn main() { println!("{:?}", quicksort(&[8, 3, 5, 3, 1])); }`
};
const binary={python:`def binary_search(values, target):\n    left, right = 0, len(values) - 1\n    while left <= right:\n        mid = left + (right - left) // 2\n        if values[mid] == target:\n            return mid\n        if values[mid] < target:\n            left = mid + 1\n        else:\n            right = mid - 1\n    return -1\n\nprint(binary_search([1, 3, 5, 7, 9], 7))`,javascript:`function binarySearch(values, target) {\n  let left = 0, right = values.length - 1;\n  while (left <= right) {\n    const mid = left + Math.floor((right - left) / 2);\n    if (values[mid] === target) return mid;\n    if (values[mid] < target) left = mid + 1;\n    else right = mid - 1;\n  }\n  return -1;\n}\nconsole.log(binarySearch([1, 3, 5, 7, 9], 7));`,typescript:`function binarySearch(values: number[], target: number): number {\n  let left = 0, right = values.length - 1;\n  while (left <= right) {\n    const mid = left + Math.floor((right - left) / 2);\n    if (values[mid] === target) return mid;\n    if (values[mid] < target) left = mid + 1;\n    else right = mid - 1;\n  }\n  return -1;\n}`,rust:`fn binary_search(values: &[i32], target: i32) -> Option<usize> {\n    let (mut left, mut right) = (0, values.len());\n    while left < right {\n        let mid = left + (right - left) / 2;\n        if values[mid] < target { left = mid + 1; }\n        else if values[mid] > target { right = mid; }\n        else { return Some(mid); }\n    }\n    None\n}\nfn main() { println!("{:?}", binary_search(&[1, 3, 5, 7, 9], 7)); }`};
const fib={python:`def fibonacci(n):\n    if n < 0:\n        raise ValueError("n must be nonnegative")\n    a, b = 0, 1\n    for _ in range(n):\n        a, b = b, a + b\n    return a\n\nprint(fibonacci(10))`,javascript:`function fibonacci(n) {\n  if (!Number.isInteger(n) || n < 0) throw new Error('Invalid n');\n  let a = 0n, b = 1n;\n  for (let i = 0; i < n; i++) [a, b] = [b, a + b];\n  return a;\n}\nconsole.log(fibonacci(10).toString());`,typescript:`function fibonacci(n: number): bigint {\n  if (!Number.isInteger(n) || n < 0) throw new Error('Invalid n');\n  let a = 0n, b = 1n;\n  for (let i = 0; i < n; i++) [a, b] = [b, a + b];\n  return a;\n}`,rust:`fn fibonacci(n: u32) -> Option<u128> {\n    let (mut a, mut b) = (0u128, 1u128);\n    for _ in 0..n {\n        let next = a.checked_add(b)?;\n        a = b; b = next;\n    }\n    Some(a)\n}\nfn main() { println!("{:?}", fibonacci(10)); }`};
export function codeLanguage(text,fallback='python'){if(/typescript|\bts\b/i.test(text))return'typescript';if(/javascript|\bjs\b/i.test(text))return'javascript';if(/rust/i.test(text))return'rust';if(/python|\bpy\b/i.test(text))return'python';return fallback;}
export function codeFor(topic,language){return ({quicksort:quick,binary_search:binary,fibonacci:fib}[topic]||quick)[language]||quick.python;}
export function complexity(topic){if(topic==='binary_search')return'二分查找要求输入已经有序。每次排除一半候选区间，时间复杂度为 O(log n)，迭代实现的额外空间为 O(1)。若有重复元素，这份实现返回其中一个匹配位置。';if(topic==='fibonacci')return'这份实现执行 n 次迭代。按固定宽度整数运算计，时间复杂度 O(n)，只保留两个数，额外变量数量 O(1)。大整数版本的实际时间和空间还会随数值位数增长。';return'快速排序的平均时间复杂度为 O(n log n)，最坏为 O(n²)。这份实现使用三个新数组，保留重复元素且不修改输入；它并非原地排序。平均辅助空间约 O(n)，极端递归路径的累计分配可能更高。';}
const inplace={
python:`def quicksort(values, low=0, high=None):
    if high is None:
        high = len(values) - 1
    def partition(lo, hi):
        pivot = values[hi]
        i = lo
        for j in range(lo, hi):
            if values[j] <= pivot:
                values[i], values[j] = values[j], values[i]
                i += 1
        values[i], values[hi] = values[hi], values[i]
        return i
    # Recurse into the smaller partition; iterate over the larger one.
    while low < high:
        mid = partition(low, high)
        if mid - low < high - mid:
            quicksort(values, low, mid - 1)
            low = mid + 1
        else:
            quicksort(values, mid + 1, high)
            high = mid - 1
    return values`,
javascript:`function quicksort(values, low = 0, high = values.length - 1) {
  function partition(lo, hi) {
    const pivot = values[hi];
    let i = lo;
    for (let j = lo; j < hi; j++) {
      if (values[j] <= pivot) {
        [values[i], values[j]] = [values[j], values[i]];
        i++;
      }
    }
    [values[i], values[hi]] = [values[hi], values[i]];
    return i;
  }
  while (low < high) {
    const mid = partition(low, high);
    if (mid - low < high - mid) {
      quicksort(values, low, mid - 1); low = mid + 1;
    } else {
      quicksort(values, mid + 1, high); high = mid - 1;
    }
  }
  return values;
}`,
rust:`fn quicksort(values: &mut [i32]) {
    if values.len() < 2 { return; }
    let last = values.len() - 1;
    let pivot = values[last];
    let mut i = 0;
    for j in 0..last {
        if values[j] <= pivot { values.swap(i, j); i += 1; }
    }
    values.swap(i, last);
    let (left, right) = values.split_at_mut(i);
    quicksort(left);
    quicksort(&mut right[1..]);
}
fn main() { let mut a = [8, 3, 5, 3, 1]; quicksort(&mut a); println!("{:?}", a); }`
};
inplace.typescript=inplace.javascript.replace('function quicksort(values, low = 0, high = values.length - 1)', 'function quicksort(values: number[], low = 0, high = values.length - 1): number[]').replace('function partition(lo, hi)', 'function partition(lo: number, hi: number): number');
const bubble={
python:`def bubble_sort(values):
    for end in range(len(values) - 1, 0, -1):
        swapped = False
        for i in range(end):
            if values[i] > values[i + 1]:
                values[i], values[i + 1] = values[i + 1], values[i]
                swapped = True
        if not swapped:
            break
    return values`,
javascript:`function bubbleSort(values) {
  for (let end = values.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      if (values[i] > values[i + 1]) {
        [values[i], values[i + 1]] = [values[i + 1], values[i]];
        swapped = true;
      }
    }
    if (!swapped) break;
  }
  return values;
}`,
rust:`fn bubble_sort(values: &mut [i32]) {
    for end in (1..values.len()).rev() {
        let mut swapped = false;
        for i in 0..end {
            if values[i] > values[i + 1] {
                values.swap(i, i + 1); swapped = true;
            }
        }
        if !swapped { break; }
    }
}
fn main() { let mut a = [3, 1, 3, -2]; bubble_sort(&mut a); println!("{:?}", a); }`
};
bubble.typescript=bubble.javascript.replace('function bubbleSort(values)', 'function bubbleSort(values: number[]): number[]');
const prime={
python:`def is_prime(n):
    if not isinstance(n, int) or n < 2:
        return False
    if n % 2 == 0:
        return n == 2
    divisor = 3
    while divisor * divisor <= n:
        if n % divisor == 0:
            return False
        divisor += 2
    return True`,
javascript:`function isPrime(n) {
  if (!Number.isSafeInteger(n) || n < 2) return false;
  if (n % 2 === 0) return n === 2;
  for (let divisor = 3; divisor <= n / divisor; divisor += 2) {
    if (n % divisor === 0) return false;
  }
  return true;
}`,
rust:`fn is_prime(n: i64) -> bool {
    if n < 2 { return false; }
    if n % 2 == 0 { return n == 2; }
    let mut divisor = 3;
    while divisor <= n / divisor {
        if n % divisor == 0 { return false; }
        divisor += 2;
    }
    true
}
fn main() { println!("{}", is_prime(29)); }`
};
prime.typescript=prime.javascript.replace('function isPrime(n)', 'function isPrime(n: number): boolean');
export function implementation(topic,language,options={}){const table={quicksort:options.inplace?inplace:quick,bubble_sort:bubble,prime,binary_search:binary,fibonacci:fib}[topic];let code=table?.[language]||null;
 if(topic==='bubble_sort'&&options.copyInput&&code){
  if(language==='python')code=code.replace('def bubble_sort(values):\n','def bubble_sort(values):\n    values = list(values)\n');
  else if(language==='javascript'||language==='typescript')code=code.replace('{\n','{\n  values = [...values];\n');
  else if(language==='rust')code=code.slice(0,code.indexOf('fn main')).replace('fn bubble_sort(', 'fn bubble_sort_inplace(')+'\nfn bubble_sort(input: &[i32]) -> Vec<i32> {\n    let mut values = input.to_vec();\n    bubble_sort_inplace(&mut values);\n    values\n}\nfn main() { let a = [3, 1, 3, -2]; println!("{:?}", bubble_sort(&a)); }';
 }return code;}
export function explainAlgorithm(topic,language='zh',options={}){
 const en=language==='en';
 const details={
  bubble_sort:options.copyInput?(en?'This bubble sort copies the input first, then swaps adjacent out-of-order elements in the copy. It returns a new list and preserves the original. Worst-case time O(n²), best case O(n), extra space O(n).':'这份冒泡排序先复制输入，再在副本中交换相邻的逆序元素。返回新的列表，原列表保持不变。最坏时间 O(n²)，最好 O(n)，额外空间 O(n)。'):en?'Bubble sort swaps adjacent out-of-order elements. This version modifies the input array in place, returns it, and stops early if no swap occurs. Worst-case time O(n²), best case O(n), auxiliary space O(1).':'冒泡排序逐轮交换相邻的逆序元素。这份实现原地修改并返回输入；某一轮没有交换时提前结束。最坏时间 O(n²)，最好 O(n)，额外空间 O(1)。',
  prime:en?'A prime has exactly two positive divisors: 1 and itself. The number 1 has only one, so it is not prime. Reject integers below 2, handle even numbers, then test odd divisors up to the square root. If n has a factor larger than √n, its paired factor is smaller than √n, so no larger trial divisors are needed. Time O(√n), auxiliary space O(1).':'质数恰好有两个正因数：1 和自身。1 只有一个正因数，所以不是质数。先排除小于 2 的整数，再处理偶数，只试除不超过平方根的奇数。若 n 的一个因数大于 √n，配对的另一个因数必小于 √n，因此只需检查到平方根。时间 O(√n)，额外空间 O(1)。',
  binary_search:en?'Binary search requires sorted input. Each step halves the search interval: O(log n) time and O(1) auxiliary space. It returns one matching index, or -1 when absent (Option in Rust).':complexity('binary_search'),
  fibonacci:en?'The iterative version performs n steps and keeps two values. Large integer arithmetic costs increase with the number of digits.':complexity('fibonacci'),
  quicksort:options.inplace?(en?'This quicksort partitions by swapping elements in the original array. Average time O(n log n), worst case O(n²); the smaller-partition recursion uses O(log n) stack space in Python/JavaScript. The returned array is the original array.':'这份快速排序通过交换元素在原数组内分区。平均时间 O(n log n)，最坏 O(n²)；Python/JavaScript 仅递归较小分区，栈空间 O(log n)。返回的仍是原数组。'):(en?'This version returns a new sorted array and preserves the input. Average time O(n log n), worst case O(n²). Temporary partitions allocate additional memory.':complexity('quicksort'))
 };return details[topic]||'';
}
